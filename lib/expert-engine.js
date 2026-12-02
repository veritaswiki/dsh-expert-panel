import { randomUUID } from "node:crypto";
import {
  BUDGET,
  LABEL_PREFIX,
  buildRunLabel,
  extractFailoverEvents,
  isConfiguredExpert,
  rosterSetupHint,
  routeOf,
  stepNudgeAt,
} from "./contracts.js";
import {
  extractChildTelemetry,
  extractTextFromBlocks,
  truncateSimple,
  truncateText,
} from "./session-analytics.js";
import {
  COMMAND_NAME,
  DELEGATION_DENY_CANDIDATES,
  SECTION_NAME,
  SECTION_ORDER,
  WRAPUP_PROMPT_TEXT,
  WRITE_DENY_CANDIDATES,
  createStepNudgeMessage,
  crossReviewPrompt,
  finalArbiterPrompt,
  followupPromptText,
  panelistRole,
} from "./prompts.js";

/**
 * Layer 3 — Expert Execution & Pipeline Engine.
 *
 * Encapsulates:
 * - child lifecycle hooks, monotonic tool guards, 60% step nudge,
 * - active-work budget watchdog (with parallel-tool refcount & initial-stall timeout),
 * - O3 budget-cutoff wrap-up round (with bounded timeout & telemetry refresh),
 * - strict `emptyConclusion` invariant & bounded multi-hop route failover,
 * - Agent Team member provisioning (generic slugging, zero hardcoded vendor regexes),
 * - `runExpert`, `runFollowupExpert`, and the 3-stage `runReviewPipeline`.
 */

const MAX_FAILOVER_HOPS = 4;

export function resolveRootAgent(ctx, agent) {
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

/** Rebuild the expert identity recorded on a child, including catalog models absent from the roster. */
export function expertFromMeta(config, meta) {
  const roster = [...(config.panelists ?? []), config.finalExpert, config.reviewer].filter(Boolean);
  return (
    roster.find((expert) => routeOf(expert) === meta.expertRoute) ?? {
      label: meta.expertLabel ?? "专家",
      provider: meta.provider ?? config.finalExpert?.provider ?? "",
      model: meta.model ?? config.finalExpert?.model ?? "",
      ...(meta.expertEffort ? { reasoningEffort: meta.expertEffort } : {}),
    }
  );
}

/** Build a valid lower-kebab-case Agent Team member name (`<= 64` chars, not `lead`). */
export function buildMemberSlug(roleTag, expert, existingMembers = []) {
  const rawBase = String(expert?.label || expert?.model || "").toLowerCase();
  const modelSlug =
    rawBase
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28)
      .replace(/-+$/g, "") || "model";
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

function scanSessionForFallback(meta, telemetry) {
  let text = "";
  let fallbackReasoning = "";
  if (!meta?.session || typeof meta.session.snapshotEvents !== "function") {
    return { text, fallbackReasoning };
  }
  // Extract genuine assistant prose first; never populate `text` with reasoning here
  // so the O3 wrap-up round can still fire when no real prose exists.
  const evs = meta.session.snapshotEvents(meta.startSeq ?? 0);
  for (let i = evs.length - 1; i >= 0; i--) {
    if (evs[i]?.type !== "assistant/message") continue;
    const msgContent = evs[i].data?.message?.content;
    const prose = extractTextFromBlocks(msgContent);
    const reasoning = Array.isArray(msgContent)
      ? msgContent.filter((b) => b?.type === "reasoning" && b.text).map((b) => b.text.trim()).join("\n")
      : "";
    if (prose) {
      text = prose;
      break;
    }
    if (!fallbackReasoning && reasoning) {
      fallbackReasoning = `（专家已执行 ${telemetry.steps} 步 / ${telemetry.totalTools} 次工具调用后收尾，最后推理摘要）：\n${truncateText(reasoning, 1500)}`;
    }
  }
  return { text, fallbackReasoning };
}

async function awaitWithTimeout(promise, timeoutMs) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return await promise;
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("wrapup timed out")), timeoutMs);
        if (typeof timer === "object" && timer !== null && "unref" in timer) {
          try {
            timer.unref();
          } catch {
            /* ignore */
          }
        }
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function formatTimeoutBanner(timedOutReason, timeoutSeconds) {
  const reasonDesc =
    timedOutReason === "stall"
      ? "首步流式响应超时无输出，触发防卡死熔断"
      : timedOutReason === "idle"
        ? "连续 5 分钟无流式响应/工具进展，触发防卡死熔断"
        : `已达单轮有效工作时长上限（${Math.round((timeoutSeconds ?? BUDGET.DEFAULT_TIMEOUT_S) / 60)} 分钟，不含工具执行等待）`;
  return `> ⏱️ **${reasonDesc}，系统已自动收尾并提取已完成成果**`;
}

export function createExpertEngine({ ctx, config, store, timing = {} }) {
  const watchdogIntervalMs = timing.watchdogIntervalMs ?? 5_000;
  const idleTimeoutMs = timing.idleTimeoutMs ?? 300_000;
  const stallMaxMs = timing.stallMaxMs ?? 300_000;
  const wrapupTimeoutMs = timing.wrapupTimeoutMs ?? 90_000;

  function interruptChildBestEffort(childId, rootId) {
    try {
      ctx.subagents.interrupt?.(childId, { kind: "user", parentSessionId: rootId });
    } catch {
      /* ignore */
    }
    try {
      ctx.subagents.manager?.resident?.get(childId)?.handle?.agent?.cancel?.({ kind: "user" });
    } catch {
      /* ignore */
    }
  }

  /**
   * Shared active-work, idle, and initial-stall watchdog + parent-steer listener.
   * Registered BEFORE child activation/message dispatch so early events can never race
   * past listener setup, and reconciles unpaired `tool/call` counts on step/turn boundaries.
   */
  function attachActiveWorkWatchdog({
    childId,
    rootId,
    rootSession,
    getSession,
    onActiveWorkMs,
    isTimeBudgetLocked,
    lockTimeBudget,
  }) {
    const timeoutMs = (config.expertTimeoutSeconds ?? BUDGET.DEFAULT_TIMEOUT_S) * 1000;
    const stallBudgetMs = Math.min(timeoutMs, stallMaxMs);
    const startedAt = Date.now();
    let lastProgressAt = startedAt;
    let timedOut = false;
    let timedOutReason = "";
    let sawActivity = false;
    let activeToolCount = 0;
    let toolActiveSince = 0;
    let toolActiveMs = 0;
    let timeoutTimer;

    const flushActiveTools = (now) => {
      if (activeToolCount > 0) {
        if (toolActiveSince !== 0) {
          toolActiveMs += Math.max(0, now - toolActiveSince);
          toolActiveSince = 0;
        }
        activeToolCount = 0;
      }
    };

    const offProgress = ctx.on("session/event", (sess, ev) => {
      const targetSession = getSession();
      if (!targetSession || sess !== targetSession || !ev || typeof ev !== "object") return;
      const now = Date.now();
      if (ev.type === "assistant/message") {
        flushActiveTools(now);
        sawActivity = true;
        lastProgressAt = now;
      } else if (ev.type === "step/start") {
        // A new step guarantees any unpaired tool/call from an earlier step has ended.
        flushActiveTools(now);
        lastProgressAt = now;
      } else if (ev.type === "tool/call") {
        sawActivity = true;
        if (activeToolCount === 0) toolActiveSince = now;
        activeToolCount += 1;
        lastProgressAt = now;
      } else if (ev.type === "tool/result") {
        sawActivity = true;
        if (activeToolCount > 0) {
          activeToolCount -= 1;
          if (activeToolCount === 0 && toolActiveSince !== 0) {
            toolActiveMs += Math.max(0, now - toolActiveSince);
            toolActiveSince = 0;
          }
        }
        lastProgressAt = now;
      } else if (ev.type === "turn/end") {
        flushActiveTools(now);
        lastProgressAt = now;
      }
    });

    const offParentSteer = ctx.on("session/event", (sess, ev) => {
      if (!rootSession || sess !== rootSession || ev?.type !== "agent/inbox/spliced") return;
      const inserted = Array.isArray(ev.data?.inserted) ? ev.data.inserted : [];
      for (const msg of inserted) {
        if (msg?.source?.kind === "user" && msg?.source?.rpcId) {
          const userTxt = extractTextFromBlocks(msg.content);
          if (/^(停止|停下|取消|跳过|重新|够了|收尾|打断|stop|cancel|abort)/i.test(userTxt.trim())) {
            interruptChildBestEffort(childId, rootId);
          }
        }
      }
    });

    const computeActiveWorkMs = () => {
      const now = Date.now();
      const wallMs = Math.max(0, now - startedAt);
      const currentToolHoldMs = toolActiveSince !== 0 ? Math.max(0, now - toolActiveSince) : 0;
      const activeWorkMs = Math.max(0, wallMs - (toolActiveMs + currentToolHoldMs));
      onActiveWorkMs(activeWorkMs);
      return activeWorkMs;
    };

    const startTimer = () => {
      if (timeoutTimer !== undefined) return;
      timeoutTimer = setInterval(() => {
        if (timedOut) return;
        const now = Date.now();
        const wallMs = Math.max(0, now - startedAt);
        const currentToolHoldMs = toolActiveSince !== 0 ? Math.max(0, now - toolActiveSince) : 0;
        const activeWorkMs = Math.max(0, wallMs - (toolActiveMs + currentToolHoldMs));
        const idleMs = now - lastProgressAt;
        const stalledBeforeStart = !sawActivity;

        onActiveWorkMs(activeWorkMs);
        if (!stalledBeforeStart && activeWorkMs >= timeoutMs * BUDGET.TIME_LOCK_RATIO && !isTimeBudgetLocked()) {
          lockTimeBudget(now);
        }

        const overStall = stalledBeforeStart && wallMs > stallBudgetMs;
        const overIdle = !stalledBeforeStart && activeToolCount === 0 && idleMs > idleTimeoutMs;
        const overActiveBudget = !stalledBeforeStart && activeWorkMs > timeoutMs;
        const overHardCeiling = !stalledBeforeStart && wallMs > timeoutMs * 2;

        if (overStall || overIdle || overActiveBudget || overHardCeiling) {
          timedOut = true;
          timedOutReason = overStall ? "stall" : overIdle ? "idle" : "budget";
          interruptChildBestEffort(childId, rootId);
        }
      }, watchdogIntervalMs);
      if (typeof timeoutTimer === "object" && timeoutTimer !== null && "unref" in timeoutTimer) {
        try {
          timeoutTimer.unref();
        } catch {
          /* ignore */
        }
      }
    };

    const dispose = () => {
      flushActiveTools(Date.now());
      if (timeoutTimer !== undefined) {
        clearInterval(timeoutTimer);
        timeoutTimer = undefined;
      }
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
    };

    return {
      startTimer,
      dispose,
      computeActiveWorkMs,
      get timedOut() {
        return timedOut;
      },
      get timedOutReason() {
        return timedOutReason;
      },
    };
  }

  function attachGuardsAndLifecycle() {
    ctx.on(
      "agent/created",
      ({ agent }) => {
        const meta = store.getChild(agent.id);
        if (!meta) return;

        // Dispose any prior agent-scoped effects BEFORE registering new ones so stale
        // cleanup can never tear down the freshly registered section or tool restriction.
        store.disposeChildDisposer(agent.id);

        meta.session = agent.session;
        meta.startSeq = agent.session.seq;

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
              // the monotonic guard below still enforces the restriction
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
          const offEvent = agent.ctx.on("session/event", (_sess, ev) => {
            if (!ev || typeof ev !== "object") return;
            if (ev.type === "step/start") {
              meta.liveSteps = (meta.liveSteps ?? 0) + 1;
              if (meta.activeFollowup) meta.activeFollowup.liveSteps = meta.liveSteps;
              const budget = meta.maxSteps ?? config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS;
              const nudgeAt = stepNudgeAt(budget);
              if (!meta.nudged && meta.liveSteps >= nudgeAt) {
                meta.nudged = true;
                try {
                  agent.inject(createStepNudgeMessage(meta.liveSteps, budget));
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
        store.setChildDisposer(agent.id, disposeScoped);
      },
      { global: true },
    );

    ctx.on(
      "agent/disposed",
      ({ agent }) => {
        store.disposeAgent(agent.id);
      },
      { global: true },
    );

    ctx.effect(() => () => {
      store.disposeAll();
    });

    // Monotonic guard: no recursion, no writes in read-only tiers, and hard step/time budget ceiling.
    ctx.tools.guard((exec) => {
      const caller = exec.agent;
      if (!caller) return undefined;
      const meta = store.getChild(caller.id);
      if (!meta) return undefined;
      if (DELEGATION_DENY_CANDIDATES.includes(exec.name)) {
        return `专家团子会话内禁止调用 \`${exec.name}\`（防止递归召集与额外配额消耗）。你可以通过 \`send_message({ target: "lead", message: "..." })\` 与主控通信，并直接给出你的诊断或完成关键修改。`;
      }
      if (meta.readOnly && WRITE_DENY_CANDIDATES.includes(exec.name)) {
        return `当前专家处于【只读会诊】层级，禁止调用 \`${exec.name}\`。请把精确到文件与行号的方案写进结论，交由主力模型执行。`;
      }
      const maxSteps = meta.maxSteps ?? config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS;
      if (
        ((meta.liveSteps ?? 0) >= maxSteps || meta.timeBudgetLocked) &&
        exec.name !== "send_message" &&
        exec.name !== "team_task_update"
      ) {
        const reason = meta.timeBudgetLocked
          ? `单次专家运行有效时长已达安全预算上限的 ${Math.round(BUDGET.TIME_LOCK_RATIO * 100)}%`
          : `已达到单次专家运行步数预算上限（${maxSteps} 步）`;
        return `⚠️ ${reason}，为避免主会话长时间挂起或被硬中断丢失结论，系统已锁定后续工具调用。请立即基于目前已掌握的代码证据直接输出最终《裁决与后续工作部署指派单》，将剩余编码与测试交回主力模型执行！`;
      }
      return undefined;
    });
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

    // Provision as a first-class Agent Team member BEFORE startActivation so
    // `tool-agent-team` automatically mounts `send_message` and `list_agents`.
    const member = await provisionTeamMember(ctx, root, {
      childId,
      roleTag: roleTag ?? tier,
      expert,
      label,
      providerName,
      contextMode,
    });
    const memberName = member?.name;

    const maxSteps = config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS;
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
      startedAt: Date.now(),
      startSeq: 0,
      maxSteps,
      liveSteps: 0,
      currentTool: "",
      activeWorkMs: 0,
      timeBudgetLocked: false,
      failover: failover ?? null,
      failoverHistory: Array.isArray(failoverHistory) ? failoverHistory : failover ? [failover] : [],
      runSummary: store.getRun(runId)?.summary || "",
      status: "running",
      session: undefined,
      lastTelemetry: undefined,
    };
    store.registerChild(meta);

    // Attach progress & parent-steer listeners BEFORE startActivation so early
    // assistant/tool events emitted during startup are never missed.
    const watchdog = attachActiveWorkWatchdog({
      childId,
      rootId: root.id,
      rootSession: root.session,
      getSession: () => meta.session,
      onActiveWorkMs: (ms) => {
        meta.activeWorkMs = ms;
      },
      isTimeBudgetLocked: () => meta.timeBudgetLocked === true,
      lockTimeBudget: (now) => {
        meta.timeBudgetLocked = true;
        meta.timeBudgetLockedAt = now;
      },
    });

    let activation;
    let settled;
    try {
      try {
        activation = await ctx.subagents.startActivation({
          childId,
          provider: providerName,
          label,
          request: {
            parent: root,
            prompt: promptBlocks,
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
      } catch (error) {
        meta.status = "error";
        await settleTeamMember(ctx, root, childId, "failed", error instanceof Error ? error.message : String(error));
        throw error;
      }

      watchdog.startTimer();
      settled = await activation.result;
    } finally {
      watchdog.dispose();
    }

    watchdog.computeActiveWorkMs();
    let telemetry = extractChildTelemetry(meta);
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
    if (!text) {
      const scanned = scanSessionForFallback(meta, telemetry);
      text = scanned.text;
      fallbackReasoning = scanned.fallbackReasoning;
    }

    // O3: when budget/step/time cutoff leaves zero final prose, run one bounded
    // tool-locked wrap-up round so the user receives a real verdict instead of empty prose.
    const eligibleForWrapup =
      settled.stopReason === "aborted" ||
      settled.stopReason === "max-tokens" ||
      settled.stopReason === "max-steps" ||
      watchdog.timedOut;
    if (
      !text &&
      eligibleForWrapup &&
      telemetry.steps >= 3 &&
      !meta.wrapupTried &&
      !meta.userStopped &&
      !signal?.aborted
    ) {
      meta.wrapupTried = true;
      meta.timeBudgetLocked = true;
      try {
        const settled2 = await awaitWithTimeout(
          (async () => {
            await ctx.subagents.sendMessage(
              root,
              childId,
              [{ type: "text", text: WRAPUP_PROMPT_TEXT }],
              { signal },
            );
            const resumed = ctx.subagents.manager?.resident?.get(childId);
            if (!resumed?.result?.promise) return null;
            return await resumed.result.promise;
          })(),
          wrapupTimeoutMs,
        );
        if (settled2) {
          watchdog.computeActiveWorkMs();
          telemetry = extractChildTelemetry(meta);
          meta.lastTelemetry = telemetry;
          let text2 = extractTextFromBlocks(settled2.output);
          if (!text2) text2 = scanSessionForFallback(meta, telemetry).text;
          if (text2) {
            text = text2;
            settled = settled2;
            if (!meta.userStopped) meta.status = "completed";
          }
        }
      } catch {
        // Explicitly cancel/interrupt the child so a timed-out O3 wrap-up never keeps
        // running orphaned in the background burning quota or reporting "running".
        interruptChildBestEffort(childId, root.id);
      } finally {
        meta.currentTool = "";
      }
    }

    // Hard invariant: any expert finishing without genuine assistant prose is flagged
    // `emptyConclusion = true`, whether or not reasoning text could be salvaged.
    if (!text) {
      meta.emptyConclusion = true;
      if (fallbackReasoning) {
        text = fallbackReasoning;
      }
    }

    if (watchdog.timedOut) {
      const banner = formatTimeoutBanner(watchdog.timedOutReason, config.expertTimeoutSeconds);
      text = text
        ? `${banner}\n\n${text}`
        : `${banner}\n\n（本轮未产出正文，已保留 ${telemetry.steps} 步 / ${telemetry.totalTools} 次工具调用的排查痕迹，可在「DSH 专家团」页签查看完整轨迹。）`;
    }
    if (text) {
      meta.finalResponsePreview = text;
    }

    // Bounded route failover: if an expert fails at step <= 2 with zero output, retry on an
    // untried panelist route (capped at MAX_FAILOVER_HOPS to guarantee termination).
    const priorHistory = extractFailoverEvents(meta);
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
      const candidates = config.panelists.filter((p) => isConfiguredExpert(p) && !triedRoutes.has(routeOf(p)));
      const fallback = candidates.find((p) => p.provider === expert.provider) ?? candidates[0];
      if (fallback) {
        const failoverEvent = {
          from: routeOf(expert),
          to: routeOf(fallback),
          reason: settled.stopReason,
          at: Date.now(),
        };
        const sourceEvent = { ...failoverEvent, role: "source" };
        const targetEvent = { ...failoverEvent, role: "target" };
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
            label: `${LABEL_PREFIX}·${stageWord}·${fallback.label}·灾备`,
            promptBlocks,
            signal,
            contextMode,
            runId,
            failover: targetEvent,
            failoverHistory: [...meta.failoverHistory, targetEvent],
          });
        } catch {
          // keep original result if fallback also fails
        }
      }
    }

    const telemetryRecord = {
      childId: activation.childId,
      memberName,
      stageLabel: meta.stageLabel,
      expert,
      stopReason: settled.stopReason,
      telemetry,
      failover: meta.failover ?? null,
      failoverHistory: extractFailoverEvents(meta),
    };

    return {
      childId: activation.childId,
      memberName,
      stopReason: settled.stopReason,
      text,
      expert,
      telemetry,
      telemetryRecord,
      failover: meta.failover ?? null,
    };
  }

  /**
   * Multi-turn interactive follow-up: cold-resumes or steers an existing expert
   * child session with a new question/challenge and awaits its new turn result.
   */
  async function runFollowupExpert({ parent, targetSpec, question, signal, runId }) {
    const root = resolveRootAgent(ctx, parent) ?? parent;
    const meta = store.resolveExistingChild(root.id, targetSpec);
    if (!meta) {
      throw new Error(
        `未找到可追问的专家子会话（目标: "${targetSpec || "latest"}"）。请先发起一次会诊，或用 /${COMMAND_NAME} status 查看已有专家代号。`,
      );
    }

    const prevLiveSteps = meta.liveSteps ?? 0;
    const prevNudged = meta.nudged === true;
    const prevTimeLocked = meta.timeBudgetLocked === true;
    const prevActiveWorkMs = meta.activeWorkMs ?? 0;
    const prevStartSeq = meta.startSeq;

    // Start a fresh budget window for the follow-up turn without mutating the
    // completed parent run's status, stageLabel, or startedAt.
    meta.liveSteps = 0;
    meta.nudged = false;
    meta.timeBudgetLocked = false;
    meta.activeWorkMs = 0;
    const followupStartSeq = meta.session ? meta.session.seq : (meta.startSeq ?? 0);
    if (meta.session) {
      meta.startSeq = followupStartSeq;
    }

    const expert = expertFromMeta(config, meta);
    const run = store.getRun(runId);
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
      maxSteps: meta.maxSteps ?? config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS,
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

    const promptText = followupPromptText(question);
    const watchdog = attachActiveWorkWatchdog({
      childId: meta.childId,
      rootId: root.id,
      rootSession: root.session,
      getSession: () => meta.session,
      onActiveWorkMs: (ms) => {
        meta.activeWorkMs = ms;
        followupChild.activeWorkMs = ms;
      },
      isTimeBudgetLocked: () => meta.timeBudgetLocked === true,
      lockTimeBudget: (now) => {
        meta.timeBudgetLocked = true;
        meta.timeBudgetLockedAt = now;
        followupChild.timeBudgetLocked = true;
      },
    });

    let settled = { output: [], stopReason: "completed" };
    try {
      const agentTeams = ctx.get("agentTeams");
      if (agentTeams && meta.memberName) {
        await agentTeams.sendMessage(root, {
          target: meta.memberName,
          content: [{ type: "text", text: promptText }],
          signal,
        });
      } else {
        await ctx.subagents.sendMessage(root, meta.childId, [{ type: "text", text: promptText }], { signal });
      }

      const activation = ctx.subagents.manager?.resident?.get(meta.childId);
      if (activation?.result?.promise) {
        watchdog.startTimer();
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
      watchdog.dispose();
      followupChild.currentTool = "";
      followupChild.activeWorkMs = watchdog.computeActiveWorkMs();
      meta.activeFollowup = null;
      meta.liveSteps = prevLiveSteps;
      meta.nudged = prevNudged;
      meta.timeBudgetLocked = prevTimeLocked;
      meta.activeWorkMs = prevActiveWorkMs;
      meta.startSeq = prevStartSeq;
    }

    const followupMetaSnapshot = {
      ...meta,
      startSeq: followupStartSeq,
      startedAt: followupStartedAt,
      activeWorkMs: followupChild.activeWorkMs,
    };
    const telemetry = extractChildTelemetry(followupMetaSnapshot);
    let text = extractTextFromBlocks(settled.output);
    let fallbackReasoning = "";
    if (!text) {
      const scanned = scanSessionForFallback(followupMetaSnapshot, telemetry);
      text = scanned.text;
      fallbackReasoning = scanned.fallbackReasoning;
    }
    if (!text) {
      followupChild.emptyConclusion = true;
      if (fallbackReasoning) text = fallbackReasoning;
    }
    if (watchdog.timedOut) {
      const banner = formatTimeoutBanner(watchdog.timedOutReason, config.expertTimeoutSeconds);
      text = text
        ? `${banner}\n\n${text}`
        : `${banner}\n\n（本轮追问未产出正文，已保留 ${telemetry.steps} 步 / ${telemetry.totalTools} 次工具调用的排查痕迹。）`;
    }

    followupChild.responsePreview = text;
    followupChild.lastTelemetry = telemetry;
    followupChild.liveSteps = telemetry.steps || followupChild.liveSteps;

    const interrupted = Boolean(followupChild.userStopped || followupChild.status === "interrupted" || signal?.aborted);
    const stopReason = interrupted ? "interrupted" : settled.stopReason;
    const telemetryRecord = {
      childId: meta.childId,
      memberName: meta.memberName,
      stageLabel: "多轮追问",
      expert,
      stopReason,
      telemetry,
      failover: meta.failover ?? null,
      failoverHistory: extractFailoverEvents(meta),
    };

    return {
      childId: meta.childId,
      memberName: meta.memberName,
      stopReason,
      interrupted,
      text,
      expert,
      telemetry,
      telemetryRecord,
    };
  }

  /** Stage 3: the final arbiter, fed with the panel digest when available. */
  async function runFinalTier({ parent, packet, panelDigest, signal, contextMode, runId, guidance, attachments }) {
    const extraAttachments = Array.isArray(attachments) ? attachments : [];
    const result = await runExpert({
      parent,
      expert: config.finalExpert,
      tier: "final",
      roleTag: "final",
      stageLabel: "终裁定稿",
      readOnly: false,
      label: buildRunLabel("终裁", config.finalExpert.label),
      promptBlocks: [...extraAttachments, { type: "text", text: finalArbiterPrompt(config, packet, panelDigest) }],
      signal,
      contextMode,
      runId,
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

  /** Multi-round review pipeline: parallel evidence → cross-review → optional arbiter. */
  async function runReviewPipeline({
    parent,
    packet,
    attachments,
    signal,
    contextMode,
    runId,
    guidance,
    selectedPanelists,
    enableArbiter,
  }) {
    const rawPool = Array.isArray(selectedPanelists) && selectedPanelists.length > 0 ? selectedPanelists : config.panelists;
    const chosen = (Array.isArray(rawPool) ? rawPool : []).filter(isConfiguredExpert);
    if (chosen.length === 0) {
      throw new Error(rosterSetupHint(config) ?? "DSH 专家团还没有配置取证阵容，请先在设置页至少选择一位取证专家。");
    }
    const extraAttachments = Array.isArray(attachments) ? attachments : [];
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
          label: buildRunLabel("会诊", expert.label),
          promptBlocks: [...extraAttachments, { type: "text", text: packet }],
          signal,
          contextMode,
          runId,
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

    const stopped = () => store.isRunStopped(runId, signal);

    let reviewText = "";
    let reviewChildId;
    let reviewExpert = config.reviewer;
    let reviewStopReason = "completed";
    if (!stopped() && config.crossReview && verdicts.length >= 1) {
      try {
        const review = await runExpert({
          parent,
          expert: config.reviewer,
          tier: "panel",
          roleTag: "review",
          stageLabel: "交叉互审",
          readOnly: true,
          label: buildRunLabel("互审", config.reviewer.label),
          promptBlocks: [...extraAttachments, { type: "text", text: crossReviewPrompt(config, packet, verdicts) }],
          signal,
          contextMode,
          runId,
        });
        reviewText = review.text;
        reviewChildId = review.childId;
        reviewExpert = review.expert || config.reviewer;
        reviewStopReason = review.stopReason || "completed";
        telemetryRecords.push(review.telemetryRecord);
      } catch (error) {
        if (!stopped()) {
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

    if (!stopped() && enableArbiter) {
      try {
        const arbiter = await runFinalTier({
          parent,
          packet,
          panelDigest,
          signal,
          contextMode,
          runId,
          guidance,
          attachments: extraAttachments,
        });
        expertsUsed.push(...arbiter.expertsUsed);
        childIds.push(...arbiter.childIds);
        stopReasons.push(...arbiter.stopReasons);
        telemetryRecords.push(...arbiter.telemetryRecords);
        finalText = arbiter.finalText || finalText;
      } catch (error) {
        if (!stopped()) {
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
      interrupted: stopped(),
    };
  }

  return {
    attachGuardsAndLifecycle,
    runExpert,
    runFollowupExpert,
    runReviewPipeline,
  };
}
