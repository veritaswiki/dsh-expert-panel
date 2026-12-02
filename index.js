import { randomUUID } from "node:crypto";
import { registerExpertPanelHttp } from "./http-api.js";
import {
  LABEL_PREFIX as RUN_LABEL_PREFIX,
  isNonEmptyString,
  normalizeConfig,
  rosterLines,
  rosterSetupHint,
  routeOf,
} from "./lib/contracts.js";
import { Config, PLUGIN_VERSION, loadPersistedSettings } from "./lib/config-store.js";
import {
  buildLiveSessionDigest,
  extractChildTelemetry,
  extractTextFromBlocks,
  formatDurationSec,
  formatTokensCompact,
  truncateSimple,
  truncateText,
} from "./lib/session-analytics.js";
import {
  CATEGORY_LABELS,
  COMMAND_NAME,
  DELEGATION_DENY_CANDIDATES,
  LEGACY_COMMAND_NAME,
  SECTION_NAME,
  SECTION_ORDER,
  TIER_LABELS,
  TOOL_NAME,
  WRITE_DENY_CANDIDATES,
  buildMainAgentPromptSection,
  buildProblemPacket,
  createWakingUserMessage,
  crossReviewPrompt,
  deepFreeze,
  detectSummonTrigger,
  finalArbiterPrompt,
  followupPromptText,
  formatDispatch,
  panelistRole,
} from "./lib/prompts.js";

export const name = "expert-panel";
export const inject = ["tools", "subagents", "systemPrompt"];
export { Config };

function resolveRootAgent(ctx, agent) {
  if (!agent) return undefined;
  const agents = ctx.get("agents");
  if (!agents) return agent;
  const roots = agents.roots();
  if (roots.includes(agent)) return agent;

  let current = agent;
  const visited = new Set([agent.id]);
  while (current?.session?.header?.parentSession) {
    const parentId = current.session.header.parentSession;
    if (visited.has(parentId)) break;
    visited.add(parentId);
    const parent = agents.get(parentId);
    if (!parent) break;
    if (roots.includes(parent)) return parent;
    current = parent;
  }
  return roots[0] ?? agent;
}

/** Bound the approval wait so a missed card can never hang the turn forever. */
async function askWithTimeout(userQuestions, request, timeoutMs) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return { kind: "answer", answer: await userQuestions.ask(request) };
  }
  const outer = request.signal;
  if (outer?.aborted === true) throw outer.reason ?? new Error("approval aborted");
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort(outer?.reason ?? new Error("approval aborted"));
  outer?.addEventListener("abort", onOuterAbort, { once: true });
  const timer = setTimeout(() => controller.abort(new Error("expert panel approval timed out")), timeoutMs);
  try {
    return { kind: "answer", answer: await userQuestions.ask({ ...request, signal: controller.signal }) };
  } catch (error) {
    if (outer?.aborted !== true && controller.signal.aborted) return { kind: "timeout" };
    throw error;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", onOuterAbort);
  }
}

/** Rebuild the expert identity recorded on a child, including catalog models absent from the roster. */
function expertFromMeta(config, meta) {
  const roster = [...config.panelists, config.finalExpert, config.reviewer];
  return (
    roster.find((expert) => routeOf(expert) === meta.expertRoute) ?? {
      label: meta.expertLabel ?? "专家",
      provider: meta.provider ?? config.finalExpert.provider,
      model: meta.model ?? config.finalExpert.model,
      ...(meta.expertEffort ? { reasoningEffort: meta.expertEffort } : {}),
    }
  );
}

/** Build a valid lower-kebab-case Agent Team member name (`<= 64` chars, not `lead`). */
function buildMemberSlug(roleTag, expert, existingMembers = []) {
  const rawBase = String(expert?.label || expert?.model || "").toLowerCase();
  let modelSlug = rawBase
    .replace(/gemini[\s-]*4[\s-]*argon.*/g, "argon")
    .replace(/qwen[\s-]*3\.?8[\s-]*max|auto\/qmodel_38max/g, "qwen38-max")
    .replace(/kimi[\s-]*k3\.?1[\s-]*pro|auto\/kmodel_latest/g, "kimi-k31-pro")
    .replace(/glm[\s-]*5\.?3|auto\/gmodel/g, "glm53")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28)
    .replace(/-+$/g, "");
  if (!modelSlug) modelSlug = "model";
  const prefix =
    roleTag === "final"
      ? "expert-final"
      : roleTag === "review"
        ? "expert-review"
        : "expert-panel";
  const stem = `${prefix}-${modelSlug}`.replace(/-+/g, "-").slice(0, 54).replace(/-+$/g, "");
  const taken = new Set(existingMembers.map((m) => m.name));
  if (!taken.has(stem)) return stem;
  for (let i = 2; i < 100; i++) {
    const candidate = `${stem}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${stem}-${randomUUID().slice(0, 6)}`;
}

/** Convert user/model file paths into valid workspace-relative Team task writeScopes. */
function normalizeWriteScopes(files, cwd) {
  if (!Array.isArray(files) || files.length === 0) return [];
  const cleanCwd = typeof cwd === "string" && cwd.length > 0 ? cwd.replace(/\/+$/g, "") : "";
  const out = new Set();
  for (const raw of files) {
    if (typeof raw !== "string") continue;
    let candidate = raw.trim().replaceAll("\\", "/");
    if (cleanCwd && candidate.startsWith(`${cleanCwd}/`)) {
      candidate = candidate.slice(cleanCwd.length + 1);
    }
    candidate = candidate.replace(/^\.\//u, "").replace(/\/+$/u, "");
    if (!candidate || candidate.startsWith("/") || /^[a-z]:/iu.test(candidate)) continue;
    const segments = candidate.split("/");
    if (segments.some((seg) => seg.length === 0 || seg === "." || seg === "..")) continue;
    out.add(candidate);
  }
  return [...out].slice(0, 16);
}

/**
 * Register the expert subagent in the root session's `team/member` projection
 * BEFORE `startActivation` runs, so `tool-agent-team` recognizes it as an
 * active Teammate and mounts `send_message`, `list_agents`, and `team_task_*`!
 */
async function provisionTeamMember(ctx, root, { childId, roleTag, expert, label, providerName, contextMode }) {
  const agentTeams = ctx.get("agentTeams");
  if (!agentTeams?.journal || !root?.session) return undefined;
  try {
    return await agentTeams.journal.transact(root.id, async () => {
      const state = agentTeams.journal.state(root);
      if (state.failure !== undefined) return undefined;
      const existing = state.members.find((m) => m.id === childId);
      if (existing) return existing;
      const name = buildMemberSlug(roleTag, expert, state.members);
      const member = {
        id: childId,
        name,
        description: truncateSimple(`${label} (${routeOf(expert)})`, 190),
        provider: providerName,
        context: contextMode === "fork" ? "fork" : "fresh",
        phase: "provisioning",
      };
      await agentTeams.journal.appendAndFlush(root, "team/member", {
        version: 2,
        teamId: root.id,
        member,
      });
      return member;
    });
  } catch {
    return undefined;
  }
}

async function settleTeamMember(ctx, root, childId, phase, errorText) {
  const agentTeams = ctx.get("agentTeams");
  if (!agentTeams?.journal || !root?.session || !childId) return;
  try {
    await agentTeams.journal.transact(root.id, async () => {
      const state = agentTeams.journal.state(root);
      if (state.failure !== undefined) return;
      const cur = state.members.find((m) => m.id === childId);
      if (!cur || cur.phase !== "provisioning") return;
      const updated = {
        ...cur,
        phase,
        ...(phase === "failed" && errorText ? { error: truncateSimple(errorText, 190) } : {}),
      };
      await agentTeams.journal.appendAndFlush(root, "team/member", {
        version: 2,
        teamId: root.id,
        member: updated,
      });
    });
  } catch {
    // non-fatal
  }
}

/**
 * 任务板记账已按第一性原理审计移除：共享任务 DAG 不参与任何控制流，
 * 只产生「看起来在协作」的叙事与额外工具步。保留同名空实现让调用点安全。
 */
async function createExpertTeamTask() {
  return undefined;
}
async function assignExpertTeamTask() {
  return undefined;
}
async function completeExpertTeamTask() {
  return undefined;
}

function parseExpertCommand(rawInput) {
  const input = (rawInput ?? "").trim();
  const useFork = /(^|\s)--fork(\s|$)/i.test(input);
  const withoutFlag = input.replace(/(^|\s)--fork(\s|$)/gi, " ").trim();
  const tokens = withoutFlag.split(/\s+/).filter(Boolean);
  const head = (tokens[0] ?? "").toLowerCase();

  const ctxMode = useFork ? "fork" : undefined;
  if (tokens.length === 0) return { kind: "run", contextMode: ctxMode, instruction: "" };
  if (/^(status|help|-h|--help)$/.test(head)) return { kind: "status" };
  if (head === "routes") return { kind: "routes" };
  if (head === "ask" || head === "followup") {
    return {
      kind: "followup",
      target: tokens[1] ?? "",
      question: tokens.slice(2).join(" "),
    };
  }
  // 旧的 solo / final 子命令已废弃：一律走多轮评审，多余的关键字当作问题描述的一部分。
  if (/^(panel|review|diagnose)$/.test(head)) {
    return { kind: "run", contextMode: ctxMode, instruction: tokens.slice(1).join(" ") };
  }
  return { kind: "run", contextMode: ctxMode, instruction: withoutFlag };
}

export function apply(ctx, rawConfig = {}) {
  const config = normalizeConfig(rawConfig);

  /**
   * childSessionId -> {
   *   parentId, rootId, trigger, roleTag, stageLabel, readOnly,
   *   expertLabel, expertRoute, provider, model, expertEffort,
   *   runId, memberName, taskId, startedAt, startSeq, session,
   *   incomingRelays: Array<{ senderSessionId, senderName, text }>,
   *   lastTelemetry
   * }
   * Retained across turns so continuable follow-ups (`send_message` / `followup_target`)
   * preserve the expert's persona, tool guards, and team identity!
   */
  const expertChildren = new Map();
  /** childSessionId -> agent.ctx effect disposer */
  const childScopedDisposers = new Map();
  /** parentSessionId -> Set<AbortController> for manual runs */
  const manualControllers = new Map();
  /** parentSessionId -> stats */
  const sessionStats = new Map();
  /** runId -> { tier, startedAt, experts, childIds, status, telemetryRecords } */
  const runs = new Map();
  /** childSessionId -> touched file paths for presentResult locations */
  const callLocationsByChild = new Map();

  function statsFor(parentId) {
    const prev = sessionStats.get(parentId) ?? { calls: 0, panelRuns: 0, finalRuns: 0, followups: 0 };
    sessionStats.set(parentId, prev);
    return prev;
  }

  function beginRun(parentId, tier, experts, summary) {
    const runId = randomUUID().slice(0, 8);
    runs.set(runId, {
      runId,
      parentId,
      tier,
      summary: truncateSimple(summary || "", 180),
      experts: experts.map((expert) => expert.label),
      childIds: [],
      telemetryRecords: [],
      status: "running",
      startedAt: Date.now(),
    });
    return runId;
  }

  function endRun(runId, status, telemetryRecords) {
    const run = runs.get(runId);
    if (!run) return;
    run.status = status;
    if (Array.isArray(telemetryRecords)) run.telemetryRecords = telemetryRecords;
    run.finishedAt = Date.now();
    if (runs.size > 50) {
      const oldest = [...runs.values()].sort((a, b) => a.startedAt - b.startedAt)[0];
      if (oldest) runs.delete(oldest.runId);
    }
  }

  async function runExpert({
    parent,
    expert,
    tier,
    roleTag,
    stageLabel,
    readOnly,
    label,
    promptBlocks,
    signal,
    contextMode,
    runId,
    taskId,
    writeScopes,
    taskSubject,
    taskDescription,
    incomingRelays,
    failover,
    failoverHistory,
  }) {
    const providerName = contextMode === "fork" ? "fork" : "spawn";
    const provider = ctx.subagents.getProvider(providerName);
    if (!provider) {
      throw new Error(`未找到子代理后端 "${providerName}"，请确认 @deepseek-ai/dsh-subagent-${providerName}-in-process 已启用。`);
    }

    const llm = ctx.get("llm");
    if (llm) {
      await llm.resolveCallConfig(
        {
          provider: expert.provider,
          model: expert.model,
          ...(expert.reasoningEffort ? { reasoningEffort: expert.reasoningEffort } : {}),
        },
        signal,
      );
    }

    const root = resolveRootAgent(ctx, parent) ?? parent;
    const childId = randomUUID();

    // 1. Provision as a first-class Agent Team member BEFORE startActivation so
    //    `tool-agent-team` automatically installs `send_message` and `team_task_*`!
    const member = await provisionTeamMember(ctx, root, {
      childId,
      roleTag: roleTag ?? tier,
      expert,
      label,
      providerName,
      contextMode,
    });
    const memberName = member?.name;

    // 2. Create or bind the shared Team task on the task board.
    let activeTaskId = taskId;
    if (!activeTaskId && taskSubject) {
      const createdTask = await createExpertTeamTask(ctx, root, {
        subject: taskSubject,
        description: taskDescription || label,
        writeScopes,
      });
      activeTaskId = createdTask?.id;
    }

    const maxSteps = config.maxStepsPerExpert ?? 30;
    const meta = {
      childId,
      parentId: parent.id,
      rootId: root.id,
      trigger: tier,
      roleTag: roleTag ?? tier,
      stageLabel: stageLabel ?? (roleTag === "review" ? "交叉互审" : roleTag === "final" ? "终裁定稿" : "独立取证"),
      readOnly,
      expertLabel: expert.label,
      expertRoute: routeOf(expert),
      provider: expert.provider,
      model: expert.model,
      ...(expert.reasoningEffort ? { expertEffort: expert.reasoningEffort } : {}),
      runId,
      memberName,
      taskId: activeTaskId,
      startedAt: Date.now(),
      startSeq: 0,
      maxSteps,
      liveSteps: 0,
      currentTool: "",
      activeWorkMs: 0,
      timeBudgetLocked: false,
      failover: failover ?? null,
      failoverHistory: Array.isArray(failoverHistory) ? failoverHistory : failover ? [failover] : [],
      runSummary: runs.get(runId)?.summary || "",
      status: "running",
      session: undefined,
      incomingRelays: Array.isArray(incomingRelays) ? incomingRelays : [],
      lastTelemetry: undefined,
    };
    expertChildren.set(childId, meta);

    const run = runs.get(runId);
    if (run) run.childIds.push(childId);

    const rolePrompt = panelistRole(expert, readOnly, meta);
    const fullPromptBlocks = [...promptBlocks, { type: "text", text: `\n\n---\n\n${rolePrompt}` }];

    let activation;
    try {
      activation = await ctx.subagents.startActivation({
        childId,
        provider: providerName,
        label,
        request: {
          parent: root,
          prompt: fullPromptBlocks,
          agentOptions: {
            provider: expert.provider,
            model: expert.model,
            ...(expert.reasoningEffort ? { reasoningEffort: expert.reasoningEffort } : {}),
          },
        },
        signal,
        delivery: "caller",
      });
      await settleTeamMember(ctx, root, childId, "active");
      if (activeTaskId && memberName) {
        await assignExpertTeamTask(ctx, root, activeTaskId, memberName);
      }
    } catch (error) {
      meta.status = "error";
      await settleTeamMember(ctx, root, childId, "failed", error instanceof Error ? error.message : String(error));
      throw error;
    }

    // Bound execution time & watch for user steering in the parent session so the
    // parent session can NEVER hang indefinitely waiting on a runaway subagent.
    // The budget is an ACTIVE-WORK budget: time spent waiting on tools (long bash
    // jobs, sleeps, CDP probes) does not consume it, so a productive expert that
    // keeps making progress is never cut off mid-investigation.
    const timeoutMs = (config.expertTimeoutSeconds ?? 1800) * 1000;
    const startedAt = Date.now();
    let lastProgressAt = startedAt;
    let timedOut = false;
    let timedOutReason = "";
    let lastAssistantAt = 0;
    let lastToolCallAt = 0;
    let sawAssistantMessage = false;
    let toolActiveSince = 0;
    let toolActiveMs = 0;

    const offProgress = ctx.on("session/event", (sess, ev) => {
      if (sess !== meta.session || !ev || typeof ev !== "object") return;
      if (ev.type === "assistant/message") {
        sawAssistantMessage = true;
        lastAssistantAt = ev.time ?? Date.now();
        lastProgressAt = Date.now();
      } else if (ev.type === "tool/call") {
        lastToolCallAt = ev.time ?? Date.now();
        if (toolActiveSince === 0) toolActiveSince = Date.now();
      } else if (ev.type === "tool/result") {
        if (toolActiveSince !== 0) {
          toolActiveMs += Math.max(0, Date.now() - toolActiveSince);
          toolActiveSince = 0;
        }
        lastProgressAt = Date.now();
      }
    });

    const timeoutTimer = setInterval(() => {
      if (timedOut) return;
      const now = Date.now();
      const wallMs = now - startedAt;
      const currentToolHoldMs = toolActiveSince !== 0 ? Math.max(0, now - toolActiveSince) : 0;
      const activeWorkMs = Math.max(0, wallMs - (toolActiveMs + currentToolHoldMs));
      const idleMs = now - lastProgressAt;
      // A run that has produced nothing at all (no assistant message, no tool call)
      // is a stalled provider stream: its wall clock is the only signal we have.
      const stalledBeforeStart = !sawAssistantMessage && lastToolCallAt === 0;
      const budgetMs = stalledBeforeStart ? Math.max(120_000, Math.min(timeoutMs, 300_000)) : timeoutMs;
      // 时间维度软收口：当有效工作时长（不含工具等待）达到预算 70% 时，置位 timeBudgetLocked，
      // 由 ctx.tools.guard 锁定后续工具调用并强制模型在当前轮直接输出最终结论，避免被硬中断导致零正文。
      meta.activeWorkMs = activeWorkMs;
      if (!stalledBeforeStart && activeWorkMs >= budgetMs * 0.7 && !meta.timeBudgetLocked) {
        meta.timeBudgetLocked = true;
        meta.timeBudgetLockedAt = now;
      }
      // 真正的「卡死」判定：不在等待工具结果的前提下，连续 5 分钟无任何事件（兼顾 Argon high 深度推理耗时）。
      const overIdle = !stalledBeforeStart && toolActiveSince === 0 && idleMs > 300_000;
      const overActiveBudget = !stalledBeforeStart && activeWorkMs > budgetMs;
      const overHardCeiling = !stalledBeforeStart && wallMs > budgetMs * 2;
      if (overIdle || overActiveBudget || overHardCeiling) {
        timedOut = true;
        timedOutReason = overIdle ? "idle" : "budget";
        try {
          ctx.subagents.interrupt(childId, { kind: "user", parentSessionId: root.id });
        } catch {
          /* ignore */
        }
      }
    }, 5_000);
    if (typeof timeoutTimer === "object" && timeoutTimer !== null && "unref" in timeoutTimer) {
      try {
        timeoutTimer.unref();
      } catch {
        /* ignore */
      }
    }

    const offParentSteer = ctx.on("session/event", (sess, ev) => {
      if (sess !== root.session || ev?.type !== "agent/inbox/spliced") return;
      const inserted = Array.isArray(ev.data?.inserted) ? ev.data.inserted : [];
      for (const msg of inserted) {
        if (msg?.source?.kind === "user" && msg?.source?.rpcId) {
          const userTxt = extractTextFromBlocks(msg.content);
          if (/^(停止|停下|取消|跳过|重新|够了|收尾|打断|stop|cancel|abort)/i.test(userTxt.trim())) {
            try {
              ctx.subagents.interrupt(childId, { kind: "user", parentSessionId: root.id });
            } catch {
              /* ignore */
            }
          }
        }
      }
    });

    let settled;
    try {
      settled = await activation.result;
    } finally {
      clearInterval(timeoutTimer);
      try {
        offProgress?.();
      } catch {
        /* ignore */
      }
      try {
        offParentSteer?.();
      } catch {
        /* ignore */
      }
    }

    const finalWallMs = Date.now() - startedAt;
    const finalToolHoldMs = toolActiveSince !== 0 ? Math.max(0, Date.now() - toolActiveSince) : 0;
    meta.activeWorkMs = Math.max(0, finalWallMs - (toolActiveMs + finalToolHoldMs));
    const telemetry = extractChildTelemetry(meta);
    meta.lastTelemetry = telemetry;
    meta.status =
      meta.userStopped || meta.status === "interrupted"
        ? "interrupted"
        : settled.stopReason === "completed"
          ? "completed"
          : settled.stopReason;
    meta.currentTool = "";

    let text = extractTextFromBlocks(settled.output);
    let fallbackReasoning = "";
    if (!text && meta.session && typeof meta.session.snapshotEvents === "function") {
      // 先只提取真实 assistant 文本；切勿在此处用 reasoning 填充 text，否则会短路下方 O3 自动续跑收口！
      const evs = meta.session.snapshotEvents(meta.startSeq ?? 0);
      for (let i = evs.length - 1; i >= 0; i--) {
        if (evs[i]?.type === "assistant/message") {
          const msgContent = evs[i].data?.message?.content;
          const t = extractTextFromBlocks(msgContent);
          const r = Array.isArray(msgContent)
            ? msgContent.filter((b) => b?.type === "reasoning" && b.text).map((b) => b.text.trim()).join("\n")
            : "";
          if (t) {
            text = t;
            break;
          }
          if (!fallbackReasoning && r) {
            fallbackReasoning = `（专家已执行 ${telemetry.steps} 步 / ${telemetry.totalTools} 次工具调用后收尾，最后推理摘要）：\n${truncateText(r, 1500)}`;
          }
        }
      }
    }
    // O3：被预算截断且没有任何正式正文时，自动续跑一次「只收口、不再取证」的短轮，
    // 避免因最后一步仍在调工具或推理而被中断、导致用户拿到空白指派单或半截 reasoning。
    if (
      !text &&
      (settled.stopReason === "aborted" || settled.stopReason === "max-tokens") &&
      telemetry.steps >= 3 &&
      !meta.wrapupTried &&
      !meta.userStopped &&
      !signal?.aborted
    ) {
      meta.wrapupTried = true;
      meta.timeBudgetLocked = true;
      try {
        await ctx.subagents.sendMessage(
          root,
          childId,
          [
            {
              type: "text",
              text: "⏳ 上一轮已因预算/时长被系统收尾，但尚未输出正式正文结论。请**立即**在当前一步内直接输出结构化《裁决与后续工作部署指派单》：只写你已确认的根因、行号证据与交给主力模型的 Step 1/2/3，禁止再调用任何读取或搜索工具。",
            },
          ],
          { signal },
        );
        const resumed = ctx.subagents.manager?.resident?.get(childId);
        if (resumed?.result?.promise) {
          const settled2 = await resumed.result.promise;
          const text2 = extractTextFromBlocks(settled2.output);
          if (text2) {
            text = text2;
            settled = settled2;
            if (!meta.userStopped) meta.status = "completed";
          }
        }
      } catch {
        /* 续跑失败时保留原始结果 */
      }
    }
    if (!text && fallbackReasoning) {
      text = fallbackReasoning;
      meta.emptyConclusion = true;
    }

    if (timedOut) {
      const reasonDesc =
        timedOutReason === "idle"
          ? "连续 5 分钟无流式响应/工具进展，触发防卡死熔断"
          : `已达单轮有效工作时长上限（${Math.round((config.expertTimeoutSeconds ?? 1800) / 60)} 分钟，不含工具执行等待）`;
      const banner = `> ⏱️ **${reasonDesc}，系统已自动收尾并提取已完成成果**`;
      text = text ? `${banner}\n\n${text}` : `${banner}\n\n（本轮未产出正文，已保留 ${telemetry.steps} 步 / ${telemetry.totalTools} 次工具调用的排查痕迹，可在「DSH 专家团」页签查看完整轨迹。）`;
    }
    if (text) {
      meta.finalResponsePreview = text;
    }

    // 灾备路由：某位专家在第 1 步就以 0 输出失败（鉴权 / 上游 403 / 流超时）时，换一条未尝试过的路由重跑。
    // 排除 failoverHistory 里所有已走过的路由并限制最大跳数，杜绝多路由同时故障时的无限乒乓递归。
    const priorHistory = Array.isArray(meta.failoverHistory) ? meta.failoverHistory : [];
    const MAX_FAILOVER_HOPS = 4;
    if (
      settled.stopReason === "error" &&
      !text &&
      telemetry.steps <= 2 &&
      config.panelists.length > 0 &&
      priorHistory.filter((ev) => ev?.role === "target").length < MAX_FAILOVER_HOPS
    ) {
      const triedRoutes = new Set([routeOf(expert)]);
      for (const ev of priorHistory) {
        if (ev?.from) triedRoutes.add(ev.from);
        if (ev?.to) triedRoutes.add(ev.to);
      }
      const candidates = config.panelists.filter((p) => p && p.provider && p.model && !triedRoutes.has(routeOf(p)));
      const fallback = candidates.find((p) => p.provider === expert.provider) ?? candidates[0];
      if (fallback) {
        const failover = {
          from: routeOf(expert),
          to: routeOf(fallback),
          reason: settled.stopReason,
          at: Date.now(),
        };
        const sourceEvent = { ...failover, role: "source" };
        const targetEvent = { ...failover, role: "target" };
        meta.failoverHistory = [...priorHistory, sourceEvent];
        meta.failover = sourceEvent;
        const stageWord = roleTag === "review" ? "互审" : roleTag === "final" ? "终裁" : "会诊";
        try {
          return await runExpert({
            parent,
            expert: fallback,
            tier,
            roleTag,
            stageLabel: `${stageLabel || "会诊"}(灾备)`,
            readOnly,
            label: `${RUN_LABEL_PREFIX}·${stageWord}·${fallback.label}·灾备`,
            promptBlocks,
            signal,
            contextMode,
            runId,
            taskId: activeTaskId,
            writeScopes,
            incomingRelays,
            failover: targetEvent,
            failoverHistory: [...meta.failoverHistory, targetEvent],
          });
        } catch {
          // keep original result if fallback also fails
        }
      }
    }

    for (const file of [...telemetry.filesWritten, ...telemetry.filesRead]) {
      let set = callLocationsByChild.get(runId);
      if (!set) {
        set = new Set();
        callLocationsByChild.set(runId, set);
      }
      set.add(file);
    }

    // Complete the shared Team task with an execution footprint appendix
    if (activeTaskId) {
      const toolBrief =
        Object.entries(telemetry.toolCounts ?? {})
          .map(([k, v]) => `${k}×${v}`)
          .join(", ") || "无";
      const summaryAppend = [
        `### ✅ 专家执行账本（${expert.label} · \`${memberName || childId.slice(0, 8)}\`）`,
        `- **结束状态**：${settled.stopReason} · **步数**：${telemetry.steps} 步 · **耗时**：${formatDurationSec(telemetry.durationMs)} · **Token**：${formatTokensCompact(telemetry.totalTokens)}`,
        `- **工具调用（${telemetry.totalTools} 次）**：${toolBrief}`,
        ...(telemetry.filesWritten.length > 0 ? [`- **修改文件**：${telemetry.filesWritten.map((f) => `\`${f}\``).join("、")}`] : []),
        ...(telemetry.filesRead.length > 0 ? [`- **审阅文件**：${telemetry.filesRead.slice(0, 8).map((f) => `\`${f}\``).join("、")}`] : []),
        "",
        `### 核心结论摘录`,
        truncateText(text, 1200),
      ].join("\n");
      await completeExpertTeamTask(ctx, root, activeTaskId, memberName, summaryAppend);
    }

    // Ensure a Comms relay edge is recorded in the root session if the expert didn't call send_message

    const telemetryRecord = {
      childId: activation.childId,
      memberName,
      taskId: activeTaskId,
      stageLabel: meta.stageLabel,
      expert,
      stopReason: settled.stopReason,
      telemetry,
      failover: meta.failover ?? null,
      failoverHistory: Array.isArray(meta.failoverHistory) ? meta.failoverHistory : meta.failover ? [meta.failover] : [],
    };

    return {
      childId: activation.childId,
      memberName,
      taskId: activeTaskId,
      stopReason: settled.stopReason,
      text,
      expert,
      telemetry,
      telemetryRecord,
      failover: meta.failover ?? null,
    };
  }

  /**
   * Resolve an existing continuable expert child session by memberName, childId prefix,
   * expert label, or "last" (most recent expert in this root session).
   */
  function resolveExistingExpertChild(rootId, targetSpec) {
    const candidates = [...expertChildren.values()]
      .filter((m) => m.rootId === rootId || m.parentId === rootId)
      .sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0));
    if (candidates.length === 0) return undefined;
    const needle = String(targetSpec ?? "").trim().toLowerCase();
    if (!needle || needle === "last" || needle === "latest") return candidates[0];
    return (
      candidates.find((m) => m.childId.toLowerCase() === needle) ??
      candidates.find((m) => m.memberName?.toLowerCase() === needle) ??
      candidates.find((m) => m.childId.toLowerCase().startsWith(needle)) ??
      candidates.find(
        (m) =>
          m.memberName?.toLowerCase().includes(needle) ||
          m.expertLabel?.toLowerCase().includes(needle) ||
          m.expertRoute?.toLowerCase().includes(needle),
      ) ??
      candidates[0]
    );
  }

  /**
   * Multi-turn interactive follow-up: cold-resumes or steers an existing expert
   * child session with a new question/challenge and awaits its new turn result!
   */
  async function runFollowupExpert({ parent, targetSpec, question, readOnlyOverride, signal, runId }) {
    const root = resolveRootAgent(ctx, parent) ?? parent;
    const meta = resolveExistingExpertChild(root.id, targetSpec);
    if (!meta) {
      throw new Error(
        `未找到可追问的专家子会话（目标: "${targetSpec || "latest"}"）。请先发起一次会诊，或用 /${COMMAND_NAME} status 查看已有专家代号。`,
      );
    }

    const prevLiveSteps = meta.liveSteps ?? 0;
    const prevNudged = meta.nudged === true;
    const prevTimeLocked = meta.timeBudgetLocked === true;
    const prevActiveWorkMs = meta.activeWorkMs ?? 0;
    if (typeof readOnlyOverride === "boolean") {
      meta.readOnly = readOnlyOverride;
    }
    // 追问开启全新一轮步数/工时护栏，但不篡改原已完成 run 的 meta.status / stageLabel / startedAt。
    meta.liveSteps = 0;
    meta.nudged = false;
    meta.timeBudgetLocked = false;
    meta.activeWorkMs = 0;
    if (meta.session) {
      meta.startSeq = meta.session.seq;
    }

    const expert = expertFromMeta(config, meta);
    const run = runs.get(runId);
    if (run && !run.childIds.includes(meta.childId)) run.childIds.push(meta.childId);

    const followupStartedAt = Date.now();
    const followupChild = {
      childId: meta.childId,
      runId,
      parentId: root.id,
      rootId: root.id,
      expertLabel: meta.expertLabel || expert.label,
      expertRoute: meta.expertRoute || routeOf(expert),
      roleTag: "followup",
      trigger: "followup",
      stageLabel: "多轮追问",
      status: "running",
      userStopped: false,
      startedAt: followupStartedAt,
      liveSteps: 0,
      maxSteps: meta.maxSteps ?? config.maxStepsPerExpert ?? 30,
      activeWorkMs: 0,
      timeBudgetLocked: false,
      emptyConclusion: false,
      currentTool: "",
      promptPreview: question,
      responsePreview: "",
      lastTelemetry: null,
    };
    if (run) run.followupChild = followupChild;
    meta.activeFollowup = followupChild;

    const followupPrompt = followupPromptText(question);

    let settled = { output: [], stopReason: "completed" };
    try {
      const agentTeams = ctx.get("agentTeams");
      if (agentTeams && meta.memberName) {
        await agentTeams.sendMessage(root, {
          target: meta.memberName,
          content: [{ type: "text", text: followupPrompt }],
          signal,
        });
      } else {
        await ctx.subagents.sendMessage(root, meta.childId, [{ type: "text", text: followupPrompt }], { signal });
      }

      // Wait for the resumed activation in SubagentManager to settle
      const activation = ctx.subagents.manager?.resident?.get(meta.childId);
      if (activation?.result?.promise) {
        settled = await activation.result.promise;
      }
      followupChild.status =
        followupChild.userStopped || followupChild.status === "interrupted" || signal?.aborted
          ? "interrupted"
          : settled.stopReason === "completed"
            ? "completed"
            : settled.stopReason || "completed";
    } catch (error) {
      followupChild.status =
        followupChild.userStopped || followupChild.status === "interrupted" || signal?.aborted
          ? "interrupted"
          : "error";
      throw error;
    } finally {
      followupChild.currentTool = "";
      followupChild.activeWorkMs = Math.max(Number(meta.activeWorkMs) || 0, Math.max(0, Date.now() - followupStartedAt));
      meta.activeFollowup = null;
      meta.liveSteps = prevLiveSteps;
      meta.nudged = prevNudged;
      meta.timeBudgetLocked = prevTimeLocked;
      meta.activeWorkMs = prevActiveWorkMs;
    }

    const text = extractTextFromBlocks(settled.output);
    const telemetry = extractChildTelemetry({
      ...meta,
      startedAt: followupStartedAt,
      activeWorkMs: followupChild.activeWorkMs,
    });
    followupChild.responsePreview = text;
    followupChild.lastTelemetry = telemetry;
    followupChild.liveSteps = telemetry.steps || followupChild.liveSteps;

    for (const file of [...telemetry.filesWritten, ...telemetry.filesRead]) {
      let set = callLocationsByChild.get(runId);
      if (!set) {
        set = new Set();
        callLocationsByChild.set(runId, set);
      }
      set.add(file);
    }

    const interrupted = Boolean(followupChild.userStopped || followupChild.status === "interrupted" || signal?.aborted);
    const stopReason = interrupted ? "interrupted" : settled.stopReason;
    const telemetryRecord = {
      childId: meta.childId,
      memberName: meta.memberName,
      taskId: meta.taskId,
      stageLabel: "多轮追问",
      expert,
      stopReason,
      telemetry,
      failover: meta.failover ?? null,
      failoverHistory: Array.isArray(meta.failoverHistory) ? meta.failoverHistory : meta.failover ? [meta.failover] : [],
    };

    return {
      childId: meta.childId,
      memberName: meta.memberName,
      taskId: meta.taskId,
      stopReason,
      interrupted,
      text,
      expert,
      telemetry,
      telemetryRecord,
    };
  }

  /** Multi-round review pipeline: parallel evidence → cross-review → optional arbiter. */
  async function runReviewPipeline({ parent, packet, attachments, signal, contextMode, runId, guidance, selectedPanelists, writeScopes, problemSummary, enableArbiter }) {
    const rawPool = Array.isArray(selectedPanelists) && selectedPanelists.length > 0 ? selectedPanelists : config.panelists;
    const chosen = (Array.isArray(rawPool) ? rawPool : []).filter((expert) => expert && expert.provider && expert.model);
    if (chosen.length === 0) {
      throw new Error(rosterSetupHint(config) ?? "DSH 专家团还没有配置取证阵容，请先在设置页至少选择一位取证专家。");
    }
    const extraAttachments = Array.isArray(attachments) ? attachments : [];
    const root = resolveRootAgent(ctx, parent) ?? parent;
    const shortTopic = truncateSimple(problemSummary || guidance || "疑难问题会诊", 80);

    // Pre-create panelist tasks and a dependent Cross-Review task (DAG!) on the Team Task Board
    const panelistTasks = await Promise.all(
      chosen.map((expert) =>
        createExpertTeamTask(ctx, root, {
          subject: `[专家会诊] ${expert.label} 独立诊断：${shortTopic}`,
          description: `由专家团成员 ${expert.label}（\`${routeOf(expert)}\`）对当前问题进行只读独立会诊，产出根因判断与修复方案。`,
          writeScopes,
        }),
      ),
    );
    const panelistTaskIds = panelistTasks.map((t) => t?.id).filter(Boolean);

    let reviewTask;
    if (config.crossReview && chosen.length >= 1 && panelistTaskIds.length > 0) {
      reviewTask = await createExpertTeamTask(ctx, root, {
        subject: `[交叉互审] ${config.reviewer.label} 审阅各方分歧并收敛方案：${shortTopic}`,
        description: `汇总并交叉审阅 ${chosen.map((e) => e.label).join("、")} 的独立诊断，指出漏洞、裁决分歧并输出收敛的执行步骤。`,
        blockedBy: panelistTaskIds,
        writeScopes,
      });
    }

    const verdicts = [];
    const failures = [];
    const telemetryRecords = [];

    const results = await Promise.all(
      chosen.map((expert, index) =>
        runExpert({
          parent,
          expert,
          tier: "panel",
          roleTag: "panel",
          stageLabel: `会诊#${index + 1}`,
          readOnly: true,
          label: `${RUN_LABEL_PREFIX}·会诊·${expert.label}`,
          promptBlocks: [...extraAttachments, { type: "text", text: packet }],
          signal,
          contextMode,
          runId,
          taskId: panelistTasks[index]?.id,
          writeScopes,
        })
          .then((result) => ({ ok: true, index, result }))
          .catch((error) => ({ ok: false, index, expert, error })),
      ),
    );

    for (const entry of results) {
      if (entry.ok) {
        verdicts.push(entry.result);
        telemetryRecords.push(entry.result.telemetryRecord);
      } else {
        failures.push({
          expert: entry.expert,
          message: entry.error instanceof Error ? entry.error.message : String(entry.error),
        });
      }
    }

    if (verdicts.length === 0) {
      throw new Error(`专家团会诊全部失败：${failures.map((f) => `${f.expert.label}: ${f.message}`).join("; ")}`);
    }

    const digestParts = verdicts.map(
      (entry) =>
        `### 「${entry.expert.label}」（\`${routeOf(entry.expert)}\` · 编队 \`${entry.memberName || entry.childId.slice(0, 8)}\` · ${entry.telemetry?.steps ?? 0} 步 / 工具 ${entry.telemetry?.totalTools ?? 0} 次 · 状态 ${entry.stopReason}）\n${entry.text || "（无文本输出）"}`,
    );
    if (failures.length > 0) {
      digestParts.push(`### 未能完成会诊的专家\n${failures.map((f) => `- ${f.expert.label}: ${f.message}`).join("\n")}`);
    }

    const isRunStopped = () => {
      if (signal?.aborted) return true;
      const currentRun = runs.get(runId);
      if (!currentRun) return false;
      for (const cid of currentRun.childIds) {
        const m = expertChildren.get(cid);
        if (m && (m.userStopped || m.status === "interrupted")) return true;
      }
      return false;
    };

    let reviewText = "";
    let reviewChildId;
    let reviewExpert = config.reviewer;
    let reviewStopReason = "completed";
    if (!isRunStopped() && config.crossReview && verdicts.length >= 1) {
      try {
        // Build peer-to-peer relay messages from each panelist to the reviewer
        // so `dsh-context` Fleet Comms shows genuine `panelist -> reviewer` edges!
        const incomingRelays = verdicts.map((v) => ({
          senderSessionId: v.childId,
          senderName: v.memberName || v.expert.label,
          text: `【${v.expert.label} 独立会诊报告（${v.telemetry?.steps ?? 0} 步 / 工具 ${v.telemetry?.totalTools ?? 0} 次）】\n${truncateText(v.text || "（无文本输出）", 1800)}`,
        }));

        const review = await runExpert({
          parent,
          expert: config.reviewer,
          tier: "panel",
          roleTag: "review",
          stageLabel: "交叉互审",
          readOnly: true,
          label: `${RUN_LABEL_PREFIX}·互审·${config.reviewer.label}`,
          promptBlocks: [...extraAttachments, { type: "text", text: crossReviewPrompt(config, packet, verdicts) }],
          signal,
          contextMode,
          runId,
          taskId: reviewTask?.id,
          writeScopes,
          incomingRelays,
        });
        reviewText = review.text;
        reviewChildId = review.childId;
        reviewExpert = review.expert || config.reviewer;
        reviewStopReason = review.stopReason || "completed";
        telemetryRecords.push(review.telemetryRecord);
      } catch (error) {
        if (!isRunStopped()) {
          reviewText = `（交叉互审未能完成：${error instanceof Error ? error.message : String(error)}）`;
        }
      }
    }

    const panelDigest = [
      ...digestParts,
      reviewText ? `### 交叉互审与收敛结论（由「${reviewExpert.label}」汇总）\n${reviewText}` : "",
      guidance ? `### 用户附加指示\n${guidance}` : "",
    ]
      .filter((part) => part !== "")
      .join("\n\n");

    const expertsUsed = [...verdicts.map((v) => v.expert), ...(reviewChildId ? [reviewExpert] : [])];
    const childIds = [...verdicts.map((v) => v.childId), ...(reviewChildId ? [reviewChildId] : [])];
    const stopReasons = [
      ...verdicts.map((v) => `${v.expert.label}:${v.stopReason}`),
      ...(reviewChildId ? [`互审(${reviewExpert.label}):${reviewStopReason}`] : []),
    ];
    let finalText = reviewText || verdicts.map((v) => v.text).join("\n\n---\n\n");

    // ③ 终裁定稿：把「互审收敛方案」交给终裁专家做最终把关并下发指派单。
    // 这是多轮评审流程的固定第三轮，不再是「升级」或「可选旁路」。
    if (!isRunStopped() && enableArbiter) {
      try {
        const arbiter = await runFinalTier({
          parent,
          packet,
          panelDigest,
          signal,
          contextMode,
          runId,
          guidance,
          writeScopes,
          problemSummary,
          attachments: extraAttachments,
        });
        expertsUsed.push(...arbiter.expertsUsed);
        childIds.push(...arbiter.childIds);
        stopReasons.push(...arbiter.stopReasons);
        telemetryRecords.push(...arbiter.telemetryRecords);
        finalText = arbiter.finalText || finalText;
      } catch (error) {
        if (!isRunStopped()) {
          const note = `（③ 终裁定稿未能完成：${error instanceof Error ? error.message : String(error)}）`;
          finalText = `${note}\n\n${finalText}`;
        }
      }
    }

    return {
      expertsUsed,
      childIds,
      stopReasons,
      panelDigest,
      finalText,
      failures,
      telemetryRecords,
      interrupted: isRunStopped(),
    };
  }

  /** Stage 3: the final arbiter, fed with the panel digest when available. */
  async function runFinalTier({ parent, packet, panelDigest, signal, contextMode, runId, guidance, writeScopes, problemSummary, attachments }) {
    const extraAttachments = Array.isArray(attachments) ? attachments : [];
    const shortTopic = truncateSimple(problemSummary || guidance || "终裁定稿", 80);
    const result = await runExpert({
      parent,
      expert: config.finalExpert,
      tier: "final",
      roleTag: "final",
      stageLabel: "终裁定稿",
      readOnly: false,
      label: `${RUN_LABEL_PREFIX}·终裁·${config.finalExpert.label}`,
      promptBlocks: [...extraAttachments, { type: "text", text: finalArbiterPrompt(config, packet, panelDigest) }],
      signal,
      contextMode,
      runId,
      writeScopes,
      taskSubject: `[终裁定稿] ${config.finalExpert.label}：${shortTopic}`,
      taskDescription: `由终裁专家 ${config.finalExpert.label} 完成最终把关并下发《裁决与后续工作部署指派单》。`,
    });
    return {
      expertsUsed: [result.expert || config.finalExpert],
      childIds: [result.childId],
      stopReasons: [`${result.expert.label}:${result.stopReason}`],
      finalText: result.text,
      guidance,
      telemetryRecords: [result.telemetryRecord],
    };
  }

  // ---- scoped setup for expert child agents ----
  ctx.on(
    "agent/created",
    ({ agent }) => {
      const meta = expertChildren.get(agent.id);
      if (!meta) return;

      meta.session = agent.session;
      meta.startSeq = agent.session.seq;

      const existing = childScopedDisposers.get(agent.id);
      if (existing) existing();

      const disposeScoped = agent.ctx.effect(() => {
        const cleanups = [];
        const candidates = meta.readOnly
          ? [...DELEGATION_DENY_CANDIDATES, ...WRITE_DENY_CANDIDATES]
          : [...DELEGATION_DENY_CANDIDATES];
        const deny = candidates.filter((toolName) => ctx.tools.get(toolName) !== undefined);
        if (deny.length > 0) {
          try {
            cleanups.push(agent.ctx.tools.restrict({ deny }));
          } catch {
            // the guard below still enforces the restriction
          }
        }
        const expert = expertFromMeta(config, meta);
        cleanups.push(
          agent.ctx.systemPrompt.section({
            name: SECTION_NAME,
            order: SECTION_ORDER,
            interpolate: false,
            text: () => panelistRole(expert, meta.readOnly, meta),
          }),
        );

        // Track live step count and current tool in real time for the UI panel & step budget guard.
        // (Note: never append extra items to `next-turn` here, as that would trigger multiple turns!)
        const offEvent = agent.ctx.on("session/event", (_sess, ev) => {
          if (!ev || typeof ev !== "object") return;
          if (ev.type === "step/start") {
            meta.liveSteps = (meta.liveSteps ?? 0) + 1;
            if (meta.activeFollowup) meta.activeFollowup.liveSteps = meta.liveSteps;
            const budget = meta.maxSteps ?? 20;
            const nudgeAt = Math.max(3, Math.floor(budget * 0.6));
            if (!meta.nudged && meta.liveSteps >= nudgeAt) {
              meta.nudged = true;
              try {
                agent.inject(
                  deepFreeze({
                    id: randomUUID(),
                    role: "user",
                    content: [
                      {
                        type: "text",
                        text: `⏳ [专家团调度提示] 你已用掉约 ${meta.liveSteps}/${budget} 步预算。请从下一步开始收口：先把当前的根因判断与修复方案写成结构化结论（哪怕标注「暂定/待验证」），再决定是否继续深挖；务必留至少 2 步用于输出最终《裁决与后续工作部署指派单》。`,
                      },
                    ],
                    source: { kind: "plugin:expert-panel" },
                  }),
                );
              } catch {
                /* ignore */
              }
            }
          } else if (ev.type === "tool/call") {
            const toolName = String(ev.data?.name ?? "");
            if (meta.activeFollowup) meta.activeFollowup.currentTool = toolName;
            else meta.currentTool = toolName;
          } else if (ev.type === "turn/end") {
            if (meta.activeFollowup) meta.activeFollowup.currentTool = "";
            else meta.currentTool = "";
          }
        });
        cleanups.push(offEvent);

        return () => {
          for (const fn of cleanups.reverse()) {
            try {
              fn();
            } catch {
              /* ignore teardown errors */
            }
          }
        };
      });
      childScopedDisposers.set(agent.id, disposeScoped);
    },
    { global: true },
  );

  ctx.on(
    "agent/disposed",
    ({ agent }) => {
      const disposeScoped = childScopedDisposers.get(agent.id);
      if (disposeScoped) {
        childScopedDisposers.delete(agent.id);
        try {
          disposeScoped();
        } catch {
          /* ignore */
        }
      }
      // Note: we deliberately keep `expertChildren.get(agent.id)` when an expert
      // child finishes a turn and parks idle, so a later coldResume via
      // `send_message` or `followup_target` restores its persona and guards!
      const controllers = manualControllers.get(agent.id);
      if (controllers) {
        manualControllers.delete(agent.id);
        for (const controller of controllers) controller.abort(new Error("parent agent disposed"));
      }
    },
    { global: true },
  );

  ctx.effect(() => () => {
    for (const disposeScoped of childScopedDisposers.values()) {
      try {
        disposeScoped();
      } catch {
        /* ignore */
      }
    }
    childScopedDisposers.clear();
    expertChildren.clear();
    for (const controllers of manualControllers.values()) {
      for (const controller of controllers) controller.abort(new Error("expert-panel plugin unloaded"));
    }
    manualControllers.clear();
  });

  // ---- monotonic guard: no recursion, no writes in read-only tiers, and hard step budget ceiling ----
  ctx.tools.guard((exec) => {
    const caller = exec.agent;
    if (!caller) return undefined;
    const meta = expertChildren.get(caller.id);
    if (!meta) return undefined;
    if (DELEGATION_DENY_CANDIDATES.includes(exec.name)) {
      return `专家团子会话内禁止调用 \`${exec.name}\`（防止递归召集与额外配额消耗）。你可以通过 \`send_message({ target: "lead", message: "..." })\` 与主控通信，并直接给出你的诊断或完成关键修改。`;
    }
    if (meta.readOnly && WRITE_DENY_CANDIDATES.includes(exec.name)) {
      return `当前专家处于【只读会诊】层级，禁止调用 \`${exec.name}\`。请把精确到文件与行号的方案写进结论，交由主力模型执行。`;
    }
    const maxSteps = meta.maxSteps ?? config.maxStepsPerExpert ?? 30;
    if (
      ((meta.liveSteps ?? 0) >= maxSteps || meta.timeBudgetLocked) &&
      exec.name !== "send_message" &&
      exec.name !== "team_task_update"
    ) {
      const reason = meta.timeBudgetLocked
        ? `单次专家运行有效时长已达安全预算上限的 70%`
        : `已达到单次专家运行步数预算上限（${maxSteps} 步）`;
      return `⚠️ ${reason}，为避免主会话长时间挂起或被硬中断丢失结论，系统已锁定后续工具调用。请立即基于目前已掌握的代码证据直接输出最终《裁决与后续工作部署指派单》，将剩余编码与测试交回主力模型执行！`;
    }
    return undefined;
  });

  // ---- system prompt section ----
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    interpolate: false,
    text: (context) => {
      loadPersistedSettings(config);
      const agent = context?.agent;
      if (agent && expertChildren.has(agent.id)) {
        const meta = expertChildren.get(agent.id);
        const expert = expertFromMeta(config, meta);
        return panelistRole(expert, meta.readOnly, meta);
      }
      return buildMainAgentPromptSection(config);
    },
  });

  // ---- natural language & @mention trigger detector ----
  if (typeof ctx.systemPrompt.context === "function") {
    ctx.systemPrompt.context({
      name: `${SECTION_NAME}:trigger`,
      order: 950,
      interpolate: false,
      text: (context) => {
        const agent = context?.agent;
        if (!agent || expertChildren.has(agent.id)) return "";
        loadPersistedSettings(config);
        return detectSummonTrigger(agent.session, config);
      },
    });
  }

  // ---- model-facing escalation tool ----
  ctx.tools.register({
    name: TOOL_NAME,
    description:
      "Request the multi-round review Expert Panel on a high-difficulty problem, or ask a follow-up question to an existing expert subagent. There is exactly one pipeline: ① several experts gather independent evidence in parallel (read-only) → ② a reviewer cross-examines every claim and converges a plan → ③ the arbiter issues the final work dispatch (toggleable in the Expert Panel UI). No single-expert or in-session takeover modes exist. Returns a structured dispatch with an unforgeable execution telemetry ledger. To continue conversing with an already-summoned expert, pass `followup_target` and `followup_question`.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["category", "problem_summary", "attempted_steps"],
      properties: {
        category: {
          type: "string",
          enum: ["stuck_bug", "architecture", "multimodal_ui", "algorithm_security", "red_team_review"],
          description:
            "Why this warrants the panel: stuck_bug (>=2 failed attempts or elusive bug), architecture (cross-module design/refactor), multimodal_ui (visual/UI/canvas inspection), algorithm_security (complex algorithm/concurrency/security proof), or red_team_review (critical review before risky changes).",
        },
        problem_summary: {
          type: "string",
          description: "Clear, self-contained summary of the core problem, exact error messages, and what is blocking progress.",
        },
        attempted_steps: {
          type: "string",
          description: "Concrete investigation and fix attempts you already made, and why they failed or remained inconclusive.",
        },
        relevant_files: {
          type: "array",
          items: { type: "string" },
          description: "Workspace-relative or absolute paths of the key files the experts should inspect first.",
        },
        note: {
          type: "string",
          description: "Optional free-form note for the panel. There is no mode/tier parameter: every request runs the fixed multi-round review pipeline (① independent evidence → ② cross-review → ③ arbiter verdict, the last stage toggleable in the Expert Panel UI).",
        },
        expected_deliverable: {
          type: "string",
          description: "Specific decision, fix, or step-by-step work breakdown you need the panel to hand back.",
        },
        followup_target: {
          type: "string",
          description:
            "Optional: to ask a multi-turn follow-up question to an already-summoned expert subagent in this session, pass its team member name (e.g. `expert-panel-qwen38-max`), child session id prefix, or `last`.",
        },
        followup_question: {
          type: "string",
          description:
            "Optional: the follow-up question, challenge, or new verification evidence to send to `followup_target`.",
        },
      },
    },
    output: {
      schema: { type: "string" },
      render: (_args, value) => [{ type: "text", text: value }],
    },
    presentCall(args) {
      if (isNonEmptyString(args?.followup_target) || isNonEmptyString(args?.followup_question)) {
        return {
          card: "generic",
          title: `⚡ 追问专家子代理 · ${args.followup_target || "最近专家"}`,
          kind: "other",
          content: [
            {
              type: "text",
              text: truncateText(String(args?.followup_question || args?.problem_summary || ""), 260),
            },
          ],
        };
      }
      const cat = CATEGORY_LABELS[args?.category] ?? args?.category ?? "疑难杂症会诊";
      const tier = config.enableArbiter !== false ? TIER_LABELS.review : TIER_LABELS.review_no_arbiter;
      const summary = String(args?.problem_summary ?? "").trim();
      const attempted = String(args?.attempted_steps ?? "").trim();
      const files = Array.isArray(args?.relevant_files) ? args.relevant_files.map((f) => String(f).trim()).filter(Boolean) : [];
      const body = [
        `**流程**：${tier}`,
        summary ? `**卡点**：${truncateText(summary, 200)}` : "",
        attempted ? `**已排查**：${truncateText(attempted, 160)}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      return {
        card: "generic",
        title: `⚡ 申请专家团介入 · ${cat}`,
        kind: "other",
        ...(body ? { content: [{ type: "text", text: body }] } : {}),
        ...(files.length > 0 ? { locations: files.map((path) => ({ path })) } : {}),
      };
    },
    presentResult(args, result) {
      const files = new Set(
        Array.isArray(args?.relevant_files) ? args.relevant_files.map((f) => String(f).trim()).filter(Boolean) : [],
      );
      const text = extractTextFromBlocks(result?.content);
      const childMatches = text.matchAll(/`([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})`/g);
      for (const m of childMatches) {
        const meta = expertChildren.get(m[1]);
        if (meta?.lastTelemetry) {
          for (const f of meta.lastTelemetry.filesWritten ?? []) files.add(f);
          for (const f of (meta.lastTelemetry.filesRead ?? []).slice(0, 6)) files.add(f);
        }
      }
      return {
        card: "generic",
        title: "⚡ 专家团裁决与工作部署（含子会话真实取证账本）",
        content: result.content,
        ...(files.size > 0 ? { locations: [...files].slice(0, 12).map((path) => ({ path })) } : {}),
      };
    },
    async execute(args, exec) {
      const caller = exec.agent;
      if (!caller) throw new Error(`${TOOL_NAME} requires an active calling agent.`);
      if (expertChildren.has(caller.id)) throw new Error("当前已处于专家团子会话内，禁止再次召集专家团。");

      const rootAgent = resolveRootAgent(ctx, caller) ?? caller;
      const stats = statsFor(rootAgent.id);

      // Multi-turn follow-up branch: wake an existing expert session directly!
      if (isNonEmptyString(args.followup_target) || isNonEmptyString(args.followup_question)) {
        const question = String(args.followup_question || args.problem_summary || "").trim();
        if (!question) throw new Error("多轮追问时必须提供非空的 followup_question 或 problem_summary。");
        stats.calls += 1;
        stats.followups += 1;
        const runId = beginRun(rootAgent.id, "followup", [], question);
        try {
          const outcome = await runFollowupExpert({
            parent: caller,
            targetSpec: args.followup_target || args.expert || "last",
            question,
            signal: exec.signal,
            runId,
          });
          endRun(runId, "done", [outcome.telemetryRecord]);
          return formatDispatch({
            tier: "followup",
            expertsUsed: [outcome.expert],
            stopReasons: [`${outcome.expert.label}:${outcome.stopReason}`],
            finalText: outcome.text,
            config,
            userGuidance: `追问 \`${outcome.memberName || outcome.childId.slice(0, 8)}\`：${truncateText(question, 160)}`,
            childIds: [outcome.childId],
            telemetryRecords: [outcome.telemetryRecord],
          });
        } catch (error) {
          endRun(runId, "error");
          throw error;
        }
      }

      const category = args.category ?? "stuck_bug";
      const problemSummary = String(args.problem_summary ?? "").trim();
      const attemptedSteps = String(args.attempted_steps ?? "").trim();
      const relevantFiles = Array.isArray(args.relevant_files)
        ? args.relevant_files.map((f) => String(f).trim()).filter(Boolean)
        : [];
      const expectedDeliverable = args.expected_deliverable ? String(args.expected_deliverable).trim() : undefined;
      if (!problemSummary || !attemptedSteps) throw new Error("必须提供非空的 problem_summary 与 attempted_steps。");

      // Always sync the latest settings configured in the Expert Panel UI page!
      loadPersistedSettings(config);

      // 阵容为空时不跑流水线（仓库不预置默认模型）：把「去设置页配置」原样交给模型转达。
      const setupHint = rosterSetupHint(config);
      if (setupHint !== null) throw new Error(setupHint);

      // 唯一流程：多轮评审。是否启用第 ③ 轮终裁由 UI 开关决定，不再有模式选择。
      const enableArbiter = config.enableArbiter !== false;
      const tier = enableArbiter ? "review" : "review_no_arbiter";
      let selectedPanelists;
      let userGuidance = "";
      let contextMode = config.defaultContextMode;

      const userQuestions = ctx.get("userQuestions");

      if (config.requireApproval && userQuestions && rootAgent) {
        const OPT_CONFIRM = "✅ 确认启动（按 DSH 专家团当前阵容执行） (Recommended)";
        const OPT_REJECT = "❌ 暂不启动（让当前模型继续处理）";

        const activePanelList = (config.panelists ?? [])
          .filter((e) => e && e.provider && e.model)
          .map((e) => e.label)
          .join(" + ");
        const presetSummary = [
          `① 独立取证 · **${activePanelList || config.finalExpert.label}**`,
          `② 交叉互审 · **${config.reviewer.label}**`,
          enableArbiter ? `③ 终裁定稿 · **${config.finalExpert.label}**` : `③ 终裁 · 已关闭（只跑前两轮）`,
        ].join(" → ");

        const filesLine = relevantFiles.length > 0 ? `\n文件：${relevantFiles.slice(0, 4).join("、")}` : "";
        const questionText = [
          `**${CATEGORY_LABELS[category] ?? category}**`,
          `预设方案：${presetSummary}`,
          `卡点：${truncateText(problemSummary, 180)}`,
          `已排查：${truncateText(attemptedSteps, 140)}${filesLine}`,
        ].join("\n");

        const outcome = await askWithTimeout(
          userQuestions,
          {
            agent: rootAgent,
            signal: exec.signal,
            questions: [
              {
                id: "expert_confirm",
                header: "⚡ DSH 专家团启动确认",
                question: questionText,
                options: [
                  {
                    label: OPT_CONFIRM,
                    description: `直接按你在「DSH 专家团」设置页配好的阵容执行，全程带步数与有效工时收口保护。`,
                  },
                  {
                    label: OPT_REJECT,
                    description: "取消本次专家介入，不消耗专家配额，让当前模型继续排查。",
                  },
                ],
                multiSelect: false,
              },
            ],
          },
          config.approvalTimeoutSeconds * 1000,
        );

        if (outcome.kind === "timeout") {
          return [
            `## ⏳ 专家团调用申请等待超时（未消耗任何专家配额）`,
            "",
            `确认卡片等待 ${config.approvalTimeoutSeconds} 秒未收到响应，本次申请已安全取消。`,
          ].join("\n");
        }

        const answers = outcome.answer?.answers ?? [];
        const confirmAnswer = answers.find((item) => item.id === "expert_confirm") ?? answers[0];
        const chosen = confirmAnswer?.selected?.[0] ?? "";
        const customText = typeof confirmAnswer?.custom === "string" ? confirmAnswer.custom.trim() : "";
        userGuidance = customText;

        if (chosen === OPT_REJECT || (customText && /^(拒绝|不用|不要|取消|no|reject)/iu.test(customText))) {
          return [
            `# ❌ 用户已取消本次专家团启动（未消耗任何专家配额）`,
            "",
            customText
              ? `- **用户给你的排查指示**：${customText}`
              : `- **用户指示**：暂不启动专家团，请继续用当前模型深入排查。`,
          ].join("\n");
        }
        if (chosen !== OPT_CONFIRM && !customText) {
          return [
            `# ⏸️ 用户未确认专家团启动（未消耗任何专家配额）`,
            "",
            `确认卡片已关闭或被跳过，未获得明确授权，因此不启动专家团。`,
          ].join("\n");
        }
      }

      const writeScopes = normalizeWriteScopes(relevantFiles, rootAgent.session?.header?.cwd);
      const packet = buildProblemPacket({
        tier,
        category,
        problemSummary,
        attemptedSteps,
        relevantFiles,
        expectedDeliverable,
        userGuidance,
        sessionDigest: buildLiveSessionDigest(caller.session, config.maxDigestEvents),
        includeDigest: true,
      });

      stats.calls += 1;

      const activePanel = (selectedPanelists ?? config.panelists ?? []).filter((e) => e && e.provider && e.model);
      const runId = beginRun(rootAgent.id, tier, activePanel, problemSummary);
      const controller = new AbortController();
      const onExecAbort = () => controller.abort(exec.signal?.reason);
      if (exec.signal?.aborted) controller.abort(exec.signal.reason);
      else exec.signal?.addEventListener?.("abort", onExecAbort, { once: true });
      let controllers = manualControllers.get(rootAgent.id);
      if (!controllers) {
        controllers = new Set();
        manualControllers.set(rootAgent.id, controllers);
      }
      controllers.add(controller);
      try {
        const outcome = await runReviewPipeline({
          parent: caller,
          packet,
          signal: controller.signal,
          contextMode,
          runId,
          guidance: userGuidance,
          selectedPanelists,
          writeScopes,
          problemSummary,
          enableArbiter,
        });
        if (enableArbiter) stats.finalRuns += 1;
        else stats.panelRuns += 1;
        endRun(runId, outcome.interrupted || controller.signal.aborted ? "interrupted" : "done", outcome.telemetryRecords);
        return formatDispatch({ tier, config, userGuidance, ...outcome });
      } catch (error) {
        endRun(runId, controller.signal.aborted ? "interrupted" : "error");
        throw error;
      } finally {
        controllers.delete(controller);
        exec.signal?.removeEventListener?.("abort", onExecAbort);
      }
    },
  });

  // ---- human command: /expert (with /argon kept as an alias) ----
  async function handleCommand(invocation) {
    const parent = invocation.agent;
    const root = resolveRootAgent(ctx, parent) ?? parent;
    const parsed = parseExpertCommand(invocation.rawInput);

    if (parsed.kind === "status") {
      loadPersistedSettings(config);
      const validPanelists = (config.panelists ?? []).filter((e) => e && e.provider && e.model);
      const stats = sessionStats.get(root.id) ?? { calls: 0, panelRuns: 0, finalRuns: 0, followups: 0 };
      const recent = [...runs.values()]
        .filter((run) => run.parentId === root.id)
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, 6);
      const summonedExperts = [...expertChildren.values()]
        .filter((m) => m.rootId === root.id || m.parentId === root.id)
        .sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))
        .slice(0, 8);
      const tierName = (t) => (t === "followup" ? "多轮追问" : t === "review_no_arbiter" ? "前两轮评审" : "三阶段评审");
      const statusName = (s) => (s === "running" ? "进行中" : s === "error" ? "失败" : s === "interrupted" ? "已收尾" : "已完成");
      return {
        kind: "success",
        text: [
          `⚡ DSH 专家团 · dsh-expert-panel ${PLUGIN_VERSION}`,
          ``,
          `### 名册`,
          ...rosterLines(config).map((line) => `- ${line}`),
          `- 交叉互审由：${config.reviewer.label} 承担`,
          ``,
          `### 策略`,
          `- ① 独立取证并行专家数：${validPanelists.length} 位；② 交叉互审：固定开启；③ 终裁定稿：${config.enableArbiter !== false ? "开启" : "关闭"}`,
          `- 流程：① 独立取证 → ② 交叉互审${config.enableArbiter !== false ? ` → ③ 终裁定稿（${config.finalExpert.label}）` : "（终裁已关闭）"}`,
          `- 上下文模式：${config.defaultContextMode === "fork" ? "fork（继承完整历史）" : "digest（精简实时摘要）"}`,
          `- 模型主动申请审批门禁：${config.requireApproval ? "开启" : "关闭"}（超时 ${config.approvalTimeoutSeconds}s 自动取消）`,
          ``,
          `### 本会话统计与已驻留专家（支持多轮追问）`,
          `- 申请/召集次数：${stats.calls}；前两轮评审：${stats.panelRuns}；含终裁评审：${stats.finalRuns}；多轮追问：${stats.followups ?? 0}`,
          summonedExperts.length === 0
            ? `- 尚无已召集的专家子会话`
            : `- 本会话已召集的专家（可用 \`/${COMMAND_NAME} ask <代号> <问题>\` 或 \`send_message\` 追问）：\n${summonedExperts
                .map(
                  (m) =>
                    `  - \`${m.memberName || m.childId.slice(0, 8)}\` (${m.expertLabel} · \`${m.expertRoute}\`)${m.taskId ? ` · 任务 \`${m.taskId}\`` : ""}${m.lastTelemetry ? ` · ${m.lastTelemetry.steps} 步 / 工具 ${m.lastTelemetry.totalTools} 次` : ""}`,
                )
                .join("\n")}`,
          recent.length === 0
            ? ``
            : `- 最近运行批次：\n${recent.map((run) => `  - #${run.runId} [${tierName(run.tier)}] ${statusName(run.status)} · ${run.experts.join("、")}`).join("\n")}`,
          ``,
          `### 命令`,
          `- /${COMMAND_NAME} <问题描述>                发起多轮评审（① 取证 → ② 互审${config.enableArbiter !== false ? " → ③ 终裁" : ""}）`,
          `- /${COMMAND_NAME} ask <专家代号|last> <问题>  向本会话已召集的专家发起第 2+ 轮深度追问`,
          `- /${COMMAND_NAME} routes                     列出当前真实可用的模型路由`,
          `- /${COMMAND_NAME} status                     查看阵容、本会话统计与驻留专家`,
          `- 任意命令后加 --fork                         让专家继承本会话完整历史`,
        ]
          .filter((line) => line !== "")
          .join("\n"),
      };
    }

    if (parsed.kind === "routes") {
      const llm = ctx.get("llm");
      if (!llm) return { kind: "error", text: "llm 服务不可用，无法列出模型路由。" };
      const providers = llm.listProviders();
      const lines = [];
      for (const provider of providers) {
        let models = [];
        try {
          models = await llm.listModels(provider.id);
        } catch {
          models = [];
        }
        lines.push(`- **${provider.id}** — ${provider.name}`);
        for (const model of models) lines.push(`    - \`${provider.id}/${model.id}\` · ${model.name}`);
      }
      return {
        kind: "success",
        text: [
          `### 当前可用模型路由（用于配置专家库 panelists）`,
          lines.length > 0 ? lines.join("\n") : "（没有已注册的 provider）",
          ``,
          `提示：目录仅供参考，适配器也可能接受未列出的模型 id。把选中的路由写进插件配置的 \`panelists\` 即可加入专家库。`,
        ].join("\n"),
      };
    }

    if (parsed.kind === "followup") {
      const targetSpec = parsed.target || "last";
      const question = parsed.question || "请结合最新进展进一步核查你此前的诊断，并给出补充方案。";
      const meta = resolveExistingExpertChild(root.id, targetSpec);
      if (!meta) {
        return {
          kind: "error",
          text: `未找到可追问的专家子会话（目标: "${targetSpec}"）。请先使用 \`/${COMMAND_NAME} <问题>\` 召集专家团，或用 \`/${COMMAND_NAME} status\` 查看代号。`,
        };
      }
      const stats = statsFor(root.id);
      stats.calls += 1;
      stats.followups = (stats.followups ?? 0) + 1;

      const controller = new AbortController();
      let controllers = manualControllers.get(root.id);
      if (!controllers) {
        controllers = new Set();
        manualControllers.set(root.id, controllers);
      }
      controllers.add(controller);

      const expert = expertFromMeta(config, meta);
      const runId = beginRun(root.id, "followup", [expert], question);

      runFollowupExpert({
        parent,
        targetSpec,
        question,
        signal: controller.signal,
        runId,
      })
        .then((outcome) => {
          const stopped = Boolean(outcome.interrupted || controller.signal.aborted);
          endRun(runId, stopped ? "interrupted" : "done", [outcome.telemetryRecord]);
          if (stopped && !String(outcome.text || "").trim()) return;
          const liveParent = ctx.get("agents")?.get(parent.id);
          if (!liveParent || liveParent !== parent) return;
          const text = formatDispatch({
            tier: "followup",
            expertsUsed: [outcome.expert],
            stopReasons: [`${outcome.expert.label}:${outcome.stopReason}`],
            finalText: outcome.text,
            config,
            userGuidance: `追问 \`${outcome.memberName || outcome.childId.slice(0, 8)}\`：${question}`,
            childIds: [outcome.childId],
            telemetryRecords: [outcome.telemetryRecord],
          });
          const message = createWakingUserMessage(text);
          if (liveParent.status === "running") liveParent.steer(message);
          else liveParent.followup(message);
        })
        .catch((error) => {
          const stopped = Boolean(controller.signal.aborted || runs.get(runId)?.followupChild?.userStopped);
          endRun(runId, stopped ? "interrupted" : "error");
          if (stopped) return;
          const liveParent = ctx.get("agents")?.get(parent.id);
          if (!liveParent || liveParent !== parent) return;
          const message = createWakingUserMessage(
            `[DSH 专家团 · 追问异常] 追问 #${runId} 未能完成：${error instanceof Error ? error.message : String(error)}。`,
          );
          if (liveParent.status === "running") liveParent.steer(message);
          else liveParent.followup(message);
        })
        .finally(() => {
          controllers.delete(controller);
        });

      return {
        kind: "success",
        text: `⚡ 已向专家 \`${meta.memberName || meta.childId.slice(0, 8)}\`（${expert.label}）发送第 2+ 轮追问（运行编号 #${runId}），完成后将自动汇总回主会话并更新编队通讯记录。`,
      };
    }

    // 阵容为空时直接回引导文案，不启动流水线（仓库不预置默认模型）。
    loadPersistedSettings(config);
    const setupHint = rosterSetupHint(config);
    if (setupHint !== null) {
      return { kind: "error", text: setupHint };
    }

    const enableArbiter = config.enableArbiter !== false;
    const tier = enableArbiter ? "review" : "review_no_arbiter";
    const experts = (config.panelists ?? []).filter((e) => e && e.provider && e.model);
    const contextMode = parsed.contextMode ?? config.defaultContextMode;
    const instruction =
      parsed.instruction ||
      "请结合当前会话上下文与最近遇到的卡点进行多轮评审，并输出《裁决与后续工作部署指派单》。";

    const packet = buildProblemPacket({
      tier,
      category: "stuck_bug",
      problemSummary: instruction,
      attemptedSteps: `（由用户通过 /${COMMAND_NAME} 手动发起，请参考下方主会话实时摘要了解此前进展）`,
      relevantFiles: [],
      expectedDeliverable: "完成多轮评审，并输出结构化的《裁决与后续工作部署指派单》交由主力模型自动接力继续。",
      userGuidance: instruction,
      sessionDigest: buildLiveSessionDigest(parent.session, config.maxDigestEvents),
      includeDigest: true,
    });

    const attachments = Array.isArray(invocation.attachments) ? invocation.attachments : [];

    const stats = statsFor(root.id);
    stats.calls += 1;

    const controller = new AbortController();
    let controllers = manualControllers.get(root.id);
    if (!controllers) {
      controllers = new Set();
      manualControllers.set(root.id, controllers);
    }
    controllers.add(controller);

    const runId = beginRun(root.id, tier, experts, instruction);

    const kickoff = (async () => {
      try {
        return await runReviewPipeline({
          parent,
          packet,
          attachments,
          signal: controller.signal,
          contextMode,
          runId,
          guidance: instruction,
          problemSummary: instruction,
          enableArbiter,
        });
      } finally {
        controllers.delete(controller);
      }
    })();

    kickoff
      .then((outcome) => {
        if (enableArbiter) stats.finalRuns += 1;
        else stats.panelRuns += 1;
        const stopped = Boolean(outcome.interrupted || controller.signal.aborted);
        endRun(runId, stopped ? "interrupted" : "done", outcome.telemetryRecords);
        if (stopped && !String(outcome.finalText || "").trim()) return;

        const liveParent = ctx.get("agents")?.get(parent.id);
        if (!liveParent || liveParent !== parent) return;
        const text = formatDispatch({
          tier,
          expertsUsed: outcome.expertsUsed ?? [],
          stopReasons: outcome.stopReasons ?? [],
          panelDigest: outcome.panelDigest,
          finalText: outcome.finalText,
          config,
          userGuidance: instruction,
          childIds: outcome.childIds ?? [],
          telemetryRecords: outcome.telemetryRecords ?? [],
        });
        const message = createWakingUserMessage(text);
        if (liveParent.status === "running") liveParent.steer(message);
        else liveParent.followup(message);
      })
      .catch((error) => {
        const stopped = Boolean(controller.signal.aborted);
        endRun(runId, stopped ? "interrupted" : "error");
        if (stopped) return;
        const liveParent = ctx.get("agents")?.get(parent.id);
        if (!liveParent || liveParent !== parent) return;
        const message = createWakingUserMessage(
          `[⚡ DSH 专家团运行异常] 召集 #${runId}（${TIER_LABELS[tier] ?? tier}）未能完成：${error instanceof Error ? error.message : String(error)}。请主力模型继续处理当前任务。`,
        );
        if (liveParent.status === "running") liveParent.steer(message);
        else liveParent.followup(message);
      });

    const expertNames = experts.map((expert) => expert.label).join("、");
    return {
      kind: "success",
      text: [
        `⚡ 已发起 DSH 专家团评审（运行编号 #${runId}，流程：${TIER_LABELS[tier] ?? tier}）`,
        `- 参与专家：${expertNames}`,
        `- 上下文模式：${contextMode === "fork" ? "fork（继承完整历史）" : "digest（精简实时摘要）"}`,
        `- 编队联动：已自动注册编队队友身份，支持随时追问`,
        ``,
        `你可以在「DSH 专家团」页签实时查看每位专家的进度、预算与轨迹；全部结束后会自动下发《裁决与后续工作部署指派单》并唤醒主模型接力继续。`,
        `流程：① 独立取证（${experts.map((e) => e.label).join(" + ")}）→ ② 交叉互审（${config.reviewer.label}）${enableArbiter ? ` → ③ 终裁定稿（${config.finalExpert.label}）` : "（终裁已关闭）"}`,
      ]
        .filter((line) => line !== "")
        .join("\n"),
    };
  }

  ctx.inject(["commands"], (cmdCtx) => {
    const definition = {
      description:
        "发起 DSH 专家团多轮评审或追问：① 多位取证专家并行只读诊断 → ② 互审官交叉挑刺并收敛 → ③ 终裁专家下发《裁决与后续工作部署指派单》",
      input: {
        hint: "[<问题描述> | ask <专家代号|last> <追问> | routes | status] [--fork]",
        attachments: true,
      },
      handler: handleCommand,
    };
    cmdCtx.commands.register({ name: COMMAND_NAME, ...definition });
    cmdCtx.commands.register({ name: LEGACY_COMMAND_NAME, ...definition });
  });

  // Register host HTTP management & history API behind Connection's trust fence.
  registerExpertPanelHttp(ctx, { config, expertChildren, manualControllers, handleCommand, runs });
}

// The Loader resolves a plugin's runtime from its default export when one is
// present, and DSH's Config projection reads `runtime.Config`. A default object
// that omits `Config` therefore hides the schema: the row shows up as "absent"
// and no settings form is generated. Keep `Config` on both shapes so the schema
// is visible regardless of which object the Loader adopts.
export default { name, inject, apply, Config };
