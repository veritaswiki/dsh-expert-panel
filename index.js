import { registerExpertPanelHttp } from "./http-api.js";
import {
  isConfiguredExpert,
  isNonEmptyString,
  normalizeConfig,
  rosterLines,
  rosterSetupHint,
} from "./lib/contracts.js";
import { Config, PLUGIN_VERSION, loadPersistedSettings } from "./lib/config-store.js";
import { assertConfigRoutesAvailable, readHostModelCatalog } from "./lib/model-catalog.js";
import { buildLiveSessionDigest, extractTextFromBlocks, truncateText } from "./lib/session-analytics.js";
import {
  CATEGORY_LABELS,
  COMMAND_NAME,
  SECTION_NAME,
  SECTION_ORDER,
  TIER_LABELS,
  TOOL_NAME,
  buildMainAgentPromptSection,
  buildProblemPacket,
  createWakingUserMessage,
  detectSummonTrigger,
  formatDispatch,
} from "./lib/prompts.js";
import { createRunStore } from "./lib/run-store.js";
import { createExpertEngine, expertFromMeta, resolveRootAgent } from "./lib/expert-engine.js";

export const name = "expert-panel";
export const inject = ["tools", "subagents", "systemPrompt"];
export { Config };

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
  return { kind: "run", contextMode: ctxMode, instruction: withoutFlag };
}

function deliverToParent(ctx, parent, text) {
  const liveParent = ctx.get("agents")?.get(parent.id);
  if (!liveParent || liveParent !== parent) return;
  const message = createWakingUserMessage(text);
  if (liveParent.status === "running") liveParent.steer(message);
  else liveParent.followup(message);
}

function createLinkedController(store, sessionId, outerSignal) {
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort(outerSignal?.reason);
  if (outerSignal?.aborted) controller.abort(outerSignal.reason);
  else outerSignal?.addEventListener?.("abort", onOuterAbort, { once: true });
  const releaseStore = store.trackController(sessionId, controller);
  return {
    controller,
    release() {
      releaseStore();
      outerSignal?.removeEventListener?.("abort", onOuterAbort);
    },
  };
}

export function apply(ctx, rawConfig = {}) {
  const config = normalizeConfig(rawConfig);
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx, config, store });

  engine.attachGuardsAndLifecycle();

  // ---- system prompt section (root sessions only; child agents get panelistRole via agent.ctx) ----
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    interpolate: false,
    text: (context) => {
      loadPersistedSettings(config);
      const agent = context?.agent;
      if (agent && store.hasChild(agent.id)) return "";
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
        if (!agent || store.hasChild(agent.id)) return "";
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
            "Optional: to ask a multi-turn follow-up question to an already-summoned expert subagent in this session, pass its team member name (e.g. `expert-panel-alpha`), child session id prefix, or `last`.",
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
        ...(files.length > 0 ? { locations: files.map((filePath) => ({ path: filePath })) } : {}),
      };
    },
    presentResult(args, result) {
      const files = new Set(
        Array.isArray(args?.relevant_files) ? args.relevant_files.map((f) => String(f).trim()).filter(Boolean) : [],
      );
      const text = extractTextFromBlocks(result?.content);
      const childMatches = text.matchAll(/`([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})`/g);
      for (const m of childMatches) {
        const meta = store.getChild(m[1]);
        if (meta?.lastTelemetry) {
          for (const f of meta.lastTelemetry.filesWritten ?? []) files.add(f);
          for (const f of (meta.lastTelemetry.filesRead ?? []).slice(0, 6)) files.add(f);
        }
      }
      return {
        card: "generic",
        title: "⚡ 专家团裁决与工作部署（含子会话真实取证账本）",
        content: result.content,
        ...(files.size > 0 ? { locations: [...files].slice(0, 12).map((filePath) => ({ path: filePath })) } : {}),
      };
    },
    async execute(args, exec) {
      const caller = exec.agent;
      if (!caller) throw new Error(`${TOOL_NAME} requires an active calling agent.`);
      if (store.hasChild(caller.id)) throw new Error("当前已处于专家团子会话内，禁止再次召集专家团。");

      const rootAgent = resolveRootAgent(ctx, caller) ?? caller;
      const stats = store.statsFor(rootAgent.id);

      // Always sync the latest UI settings for both follow-up and review runs.
      loadPersistedSettings(config);

      // Multi-turn follow-up branch: wake an existing expert session directly!
      if (isNonEmptyString(args.followup_target) || isNonEmptyString(args.followup_question)) {
        const question = String(args.followup_question || args.problem_summary || "").trim();
        if (!question) throw new Error("多轮追问时必须提供非空的 followup_question 或 problem_summary。");
        stats.calls += 1;
        stats.followups += 1;
        const runId = store.beginRun(rootAgent.id, "followup", [], question);
        const { controller, release } = createLinkedController(store, rootAgent.id, exec.signal);
        try {
          const outcome = await engine.runFollowupExpert({
            parent: caller,
            targetSpec: args.followup_target || "last",
            question,
            signal: controller.signal,
            runId,
          });
          const stopped = Boolean(outcome.interrupted || controller.signal.aborted);
          store.endRun(runId, stopped ? "interrupted" : "done", [outcome.telemetryRecord]);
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
          const stopped = Boolean(controller.signal.aborted || store.getRun(runId)?.followupChild?.userStopped);
          store.endRun(runId, stopped ? "interrupted" : "error");
          throw error;
        } finally {
          release();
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

      const setupHint = rosterSetupHint(config);
      if (setupHint !== null) throw new Error(setupHint);

      // The UI only offers routes from DSH's model picker; this Host-side gate
      // also protects hand-edited settings from selecting anything else.
      await assertConfigRoutesAvailable(ctx, config);

      const enableArbiter = config.enableArbiter !== false;
      const tier = enableArbiter ? "review" : "review_no_arbiter";
      let userGuidance = "";
      const contextMode = config.defaultContextMode;
      const userQuestions = ctx.get("userQuestions");

      if (config.requireApproval && userQuestions && rootAgent) {
        const OPT_CONFIRM = "✅ 确认启动（按 DSH 专家团当前阵容执行） (Recommended)";
        const OPT_REJECT = "❌ 暂不启动（让当前模型继续处理）";

        const activePanelList = (config.panelists ?? [])
          .filter(isConfiguredExpert)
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

      const packet = buildProblemPacket({
        tier,
        category,
        problemSummary,
        attemptedSteps,
        relevantFiles,
        expectedDeliverable,
        userGuidance,
        sessionDigest: buildLiveSessionDigest(caller.session, config.maxDigestEvents, TOOL_NAME),
        includeDigest: true,
      });

      stats.calls += 1;
      const activePanel = (config.panelists ?? []).filter(isConfiguredExpert);
      const runId = store.beginRun(rootAgent.id, tier, activePanel, problemSummary);
      const { controller, release } = createLinkedController(store, rootAgent.id, exec.signal);

      try {
        const outcome = await engine.runReviewPipeline({
          parent: caller,
          packet,
          signal: controller.signal,
          contextMode,
          runId,
          guidance: userGuidance,
          enableArbiter,
        });
        if (enableArbiter) stats.finalRuns += 1;
        else stats.panelRuns += 1;
        store.endRun(
          runId,
          outcome.interrupted || controller.signal.aborted ? "interrupted" : "done",
          outcome.telemetryRecords,
        );
        return formatDispatch({ tier, config, userGuidance, ...outcome });
      } catch (error) {
        store.endRun(runId, store.isRunStopped(runId, controller.signal) ? "interrupted" : "error");
        throw error;
      } finally {
        release();
      }
    },
  });

  // ---- human command: /expert ----
  async function handleCommand(invocation) {
    const parent = invocation.agent;
    const root = resolveRootAgent(ctx, parent) ?? parent;
    const parsed = parseExpertCommand(invocation.rawInput);

    if (parsed.kind === "status") {
      loadPersistedSettings(config);
      const validPanelists = (config.panelists ?? []).filter(isConfiguredExpert);
      const stats = store.getStats(root.id);
      const recent = store.listRunsForSession(root.id, 6);
      const summonedExperts = store.listChildrenForSession(root.id, 8);
      const tierName = (t) => (t === "followup" ? "多轮追问" : t === "review_no_arbiter" ? "前两轮评审" : "三阶段评审");
      const statusName = (s) => (s === "running" ? "进行中" : s === "error" ? "失败" : s === "interrupted" ? "已收尾" : "已完成");
      return {
        kind: "success",
        text: [
          `⚡ DSH 专家团 · dsh-expert-panel ${PLUGIN_VERSION}`,
          "",
          `### 名册`,
          ...rosterLines(config).map((line) => `- ${line}`),
          `- 交叉互审由：${config.reviewer.label} 承担`,
          "",
          `### 策略`,
          `- ① 独立取证并行专家数：${validPanelists.length} 位；② 交叉互审：固定开启；③ 终裁定稿：${config.enableArbiter !== false ? "开启" : "关闭"}`,
          `- 流程：① 独立取证 → ② 交叉互审${config.enableArbiter !== false ? ` → ③ 终裁定稿（${config.finalExpert.label}）` : "（终裁已关闭）"}`,
          `- 上下文模式：${config.defaultContextMode === "fork" ? "fork（继承完整历史）" : "digest（精简实时摘要）"}`,
          `- 模型主动申请审批门禁：${config.requireApproval ? "开启" : "关闭"}（超时 ${config.approvalTimeoutSeconds}s 自动取消）`,
          "",
          `### 本会话统计与已驻留专家（支持多轮追问）`,
          `- 申请/召集次数：${stats.calls}；前两轮评审：${stats.panelRuns}；含终裁评审：${stats.finalRuns}；多轮追问：${stats.followups ?? 0}`,
          summonedExperts.length === 0
            ? `- 尚无已召集的专家子会话`
            : `- 本会话已召集的专家（可用 \`/${COMMAND_NAME} ask <代号> <问题>\` 或 \`send_message\` 追问）：\n${summonedExperts
                .map(
                  (m) =>
                    `  - \`${m.memberName || m.childId.slice(0, 8)}\` (${m.expertLabel} · \`${m.expertRoute}\`)${m.lastTelemetry ? ` · ${m.lastTelemetry.steps} 步 / 工具 ${m.lastTelemetry.totalTools} 次` : ""}`,
                )
                .join("\n")}`,
          recent.length === 0
            ? ""
            : `- 最近运行批次：\n${recent.map((run) => `  - #${run.runId} [${tierName(run.tier)}] ${statusName(run.status)} · ${run.experts.join("、")}`).join("\n")}`,
          "",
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
      const catalog = await readHostModelCatalog(ctx);
      if (!catalog.ok) {
        return {
          kind: "error",
          text: `${catalog.reason}。请先在 DSH 中配置 provider 与模型凭据，再查看模型目录。`,
        };
      }
      const lines = [];
      for (const provider of catalog.groups) {
        lines.push(`- **${provider.id}** — ${provider.name}`);
        for (const model of provider.models) {
          const efforts = Array.isArray(model.reasoning?.efforts)
            ? model.reasoning.efforts
                .map((effort) => (typeof effort === "string" ? effort : effort?.id))
                .filter(Boolean)
            : [];
          lines.push(
            `    - \`${provider.id}/${model.id}\` · ${model.name}${efforts.length > 0 ? `（推理档位：${efforts.join(" / ")}）` : ""}`,
          );
        }
      }
      const failureLines = catalog.failures.map(
        (failure) => `- ⚠️ **${failure.id}** — ${failure.name} 读取失败：${failure.message}`,
      );
      return {
        kind: "success",
        text: [
          `### DSH 模型选择目录（配置专家阵容的唯一来源）`,
          lines.length > 0 ? lines.join("\n") : "（DSH 模型目录为空）",
          ...(failureLines.length > 0 ? ["", "### 读取失败的 provider", ...failureLines] : []),
          "",
          `提示：插件只接受上面列出的 provider/model 与推理档位；请打开「DSH 专家团 → 设置」从同一份目录中选择，不支持手填未列出的路由。`,
        ].join("\n"),
      };
    }

    if (parsed.kind === "followup") {
      loadPersistedSettings(config);
      const targetSpec = parsed.target || "last";
      const question = parsed.question || "请结合最新进展进一步核查你此前的诊断，并给出补充方案。";
      const meta = store.resolveExistingChild(root.id, targetSpec);
      if (!meta) {
        return {
          kind: "error",
          text: `未找到可追问的专家子会话（目标: "${targetSpec}"）。请先使用 \`/${COMMAND_NAME} <问题>\` 召集专家团，或用 \`/${COMMAND_NAME} status\` 查看代号。`,
        };
      }
      const stats = store.statsFor(root.id);
      stats.calls += 1;
      stats.followups = (stats.followups ?? 0) + 1;

      const controller = new AbortController();
      const releaseController = store.trackController(root.id, controller);
      const expert = expertFromMeta(config, meta);
      const runId = store.beginRun(root.id, "followup", [expert], question);

      engine
        .runFollowupExpert({
          parent,
          targetSpec,
          question,
          signal: controller.signal,
          runId,
        })
        .then((outcome) => {
          const stopped = Boolean(outcome.interrupted || controller.signal.aborted);
          store.endRun(runId, stopped ? "interrupted" : "done", [outcome.telemetryRecord]);
          if (stopped && !String(outcome.text || "").trim()) return;
          deliverToParent(
            ctx,
            parent,
            formatDispatch({
              tier: "followup",
              expertsUsed: [outcome.expert],
              stopReasons: [`${outcome.expert.label}:${outcome.stopReason}`],
              finalText: outcome.text,
              config,
              userGuidance: `追问 \`${outcome.memberName || outcome.childId.slice(0, 8)}\`：${question}`,
              childIds: [outcome.childId],
              telemetryRecords: [outcome.telemetryRecord],
            }),
          );
        })
        .catch((error) => {
          const stopped = Boolean(controller.signal.aborted || store.getRun(runId)?.followupChild?.userStopped);
          store.endRun(runId, stopped ? "interrupted" : "error");
          if (stopped) return;
          deliverToParent(
            ctx,
            parent,
            `[DSH 专家团 · 追问异常] 追问 #${runId} 未能完成：${error instanceof Error ? error.message : String(error)}。`,
          );
        })
        .finally(releaseController);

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
    const experts = (config.panelists ?? []).filter(isConfiguredExpert);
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
      sessionDigest: buildLiveSessionDigest(parent.session, config.maxDigestEvents, TOOL_NAME),
      includeDigest: true,
    });

    const attachments = Array.isArray(invocation.attachments) ? invocation.attachments : [];
    const stats = store.statsFor(root.id);
    stats.calls += 1;

    const controller = new AbortController();
    const releaseController = store.trackController(root.id, controller);
    const runId = store.beginRun(root.id, tier, experts, instruction);

    engine
      .runReviewPipeline({
        parent,
        packet,
        attachments,
        signal: controller.signal,
        contextMode,
        runId,
        guidance: instruction,
        enableArbiter,
      })
      .then((outcome) => {
        if (enableArbiter) stats.finalRuns += 1;
        else stats.panelRuns += 1;
        const stopped = Boolean(outcome.interrupted || controller.signal.aborted);
        store.endRun(runId, stopped ? "interrupted" : "done", outcome.telemetryRecords);
        if (stopped && !String(outcome.finalText || "").trim()) return;
        deliverToParent(
          ctx,
          parent,
          formatDispatch({
            tier,
            expertsUsed: outcome.expertsUsed ?? [],
            stopReasons: outcome.stopReasons ?? [],
            panelDigest: outcome.panelDigest,
            finalText: outcome.finalText,
            config,
            userGuidance: instruction,
            childIds: outcome.childIds ?? [],
            telemetryRecords: outcome.telemetryRecords ?? [],
          }),
        );
      })
      .catch((error) => {
        const stopped = store.isRunStopped(runId, controller.signal);
        store.endRun(runId, stopped ? "interrupted" : "error");
        if (stopped) return;
        deliverToParent(
          ctx,
          parent,
          `[⚡ DSH 专家团运行异常] 召集 #${runId}（${TIER_LABELS[tier] ?? tier}）未能完成：${error instanceof Error ? error.message : String(error)}。请主力模型继续处理当前任务。`,
        );
      })
      .finally(releaseController);

    const expertNames = experts.map((expert) => expert.label).join("、");
    return {
      kind: "success",
      text: [
        `⚡ 已发起 DSH 专家团评审（运行编号 #${runId}，流程：${TIER_LABELS[tier] ?? tier}）`,
        `- 参与专家：${expertNames}`,
        `- 上下文模式：${contextMode === "fork" ? "fork（继承完整历史）" : "digest（精简实时摘要）"}`,
        `- 编队联动：已自动注册编队队友身份，支持随时追问`,
        "",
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
  });

  // Register host HTTP management & history API behind Connection's trust fence.
  registerExpertPanelHttp(ctx, { config, store, handleCommand });
}

// The Loader resolves a plugin's runtime from its default export when one is
// present, and DSH's Config projection reads `runtime.Config`. A default object
// that omits `Config` therefore hides the schema: the row shows up as "absent"
// and no settings form is generated. Keep `Config` on both shapes so the schema
// is visible regardless of which object the Loader adopts.
export default { name, inject, apply, Config };
