import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const LABEL_PREFIX = "⚡专家团";

function parseRunLabel(label) {
  const rest = String(label ?? "").slice(LABEL_PREFIX.length);
  const parts = rest.split("·").map((p) => p.trim()).filter(Boolean);
  return { tier: parts[0] ?? "会诊", expert: parts.slice(1).join(" · ") || "未知专家" };
}

function dshRootDir() {
  if (process.env.DSH_HOME) return process.env.DSH_HOME;
  return path.join(os.homedir(), ".dsh");
}

function settingsFilePath() {
  return path.join(dshRootDir(), "state", "expert-panel-settings.json");
}

function sanitizeExpert(raw, fallback) {
  if (!raw || typeof raw !== "object") return fallback;
  const provider = typeof raw.provider === "string" && raw.provider.trim() ? raw.provider.trim() : fallback?.provider;
  const model = typeof raw.model === "string" && raw.model.trim() ? raw.model.trim() : fallback?.model;
  if (!provider || !model) return fallback;
  const label =
    typeof raw.label === "string" && raw.label.trim()
      ? raw.label.trim()
      : fallback?.label || model.split("/").pop() || model;
  const out = { label, provider, model };
  if (typeof raw.reasoningEffort === "string" && raw.reasoningEffort.trim()) {
    out.reasoningEffort = raw.reasoningEffort.trim();
  }
  return out;
}

/**
 * 显式清空（null / 空对象 / 三个字段都为空）与「字段未传」必须区分：
 * 前者表示「自动 / 不指定」，后者表示「保持原值」。旧实现把两者都当保持，
 * 于是设置页选择「留空」后刷新又会弹回原值。
 */
function isClearingExpertPatch(raw) {
  if (raw === null) return true;
  if (typeof raw !== "object" || Array.isArray(raw)) return false;
  const keys = Object.keys(raw);
  if (keys.length === 0) return true;
  const allowed = new Set(["label", "provider", "model", "reasoningEffort"]);
  if (keys.some((key) => !allowed.has(key))) return false;
  for (const key of keys) {
    if (typeof raw[key] !== "string") return false;
  }
  const hasLabel = typeof raw.label === "string" && raw.label.trim().length > 0;
  const hasProvider = typeof raw.provider === "string" && raw.provider.trim().length > 0;
  const hasModel = typeof raw.model === "string" && raw.model.trim().length > 0;
  return !hasLabel && !hasProvider && !hasModel;
}

export function loadPersistedSettings(config) {
  const file = settingsFilePath();
  if (!fs.existsSync(file)) return config;
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    applySettingsPatch(config, saved);
  } catch {
    // ignore malformed state file
  }
  return config;
}

export function applySettingsPatch(config, patch) {
  if (!patch || typeof patch !== "object") return config;
  if (typeof patch.enableArbiter === "boolean") {
    config.enableArbiter = patch.enableArbiter;
  }
  // 先落取证阵容：终裁 / 互审的「跟随第一位」需要读到最新的第一位。
  if (Array.isArray(patch.panelists)) {
    const cleaned = patch.panelists
      .map((item, idx) => sanitizeExpert(item, { label: `专家 ${idx + 1}`, provider: "", model: "" }))
      .filter((item) => item && item.provider && item.model);
    if (cleaned.length > 0) config.panelists = cleaned;
    else if (patch.panelists.length === 0) config.panelists = [];
    config.maxPanelists = Math.max(1, Array.isArray(config.panelists) ? config.panelists.length : 1);
  }
  const firstPanelist = Array.isArray(config.panelists) ? config.panelists[0] : undefined;
  // auto 是持久化语义，不是一次性的值复制：后续阵容变化仍要跟随新的第一位。
  if (typeof patch.finalAuto === "boolean") config.finalAuto = patch.finalAuto;
  if (typeof patch.reviewerAuto === "boolean") config.reviewerAuto = patch.reviewerAuto;
  if (patch.finalExpert !== undefined) {
    if (isClearingExpertPatch(patch.finalExpert)) {
      config.finalAuto = true;
    } else {
      const next = sanitizeExpert(patch.finalExpert, config.finalExpert);
      config.finalAuto = false;
      if (next) config.finalExpert = next;
    }
  }
  if (config.finalAuto) {
    config.finalExpert = firstPanelist ?? { label: "终裁专家", provider: "", model: "" };
  }
  // 单专家 / 原地接管模式已移除，旧配置里的 soloExpert 直接忽略。
  if (patch.workerModel !== undefined) {
    config.workerModel = isClearingExpertPatch(patch.workerModel)
      ? null
      : sanitizeExpert(patch.workerModel, config.workerModel);
  }
  if (patch.reviewer !== undefined) {
    if (isClearingExpertPatch(patch.reviewer)) {
      config.reviewerAuto = true;
    } else {
      const next = sanitizeExpert(patch.reviewer, config.reviewer);
      config.reviewerAuto = false;
      if (next) config.reviewer = next;
    }
  }
  if (config.reviewerAuto) {
    const configuredFinal =
      config.finalExpert?.provider && config.finalExpert?.model ? config.finalExpert : undefined;
    config.reviewer = firstPanelist ?? configuredFinal ?? { label: "互审官", provider: "", model: "" };
  }
  // 交叉互审是多轮评审的固定第 ② 轮，不再可关闭。
  if (typeof patch.requireApproval === "boolean") {
    config.requireApproval = patch.requireApproval;
  }
  if (Number.isInteger(patch.maxStepsPerExpert) && patch.maxStepsPerExpert >= 4 && patch.maxStepsPerExpert <= 90) {
    config.maxStepsPerExpert = patch.maxStepsPerExpert;
  }
  if (Number.isInteger(patch.expertTimeoutSeconds) && patch.expertTimeoutSeconds >= 60 && patch.expertTimeoutSeconds <= 3600) {
    config.expertTimeoutSeconds = patch.expertTimeoutSeconds;
  }
  return config;
}

export function savePersistedSettings(config, patch) {
  applySettingsPatch(config, patch);
  const file = settingsFilePath();
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      JSON.stringify(
        {
          enableArbiter: config.enableArbiter !== false,
          finalAuto: config.finalAuto === true,
          finalExpert: config.finalAuto ? null : config.finalExpert ?? null,

          workerModel: config.workerModel ?? null,
          panelists: config.panelists,
          reviewerAuto: config.reviewerAuto === true,
          reviewer: config.reviewerAuto ? null : config.reviewer ?? null,

          requireApproval: config.requireApproval,

          maxStepsPerExpert: config.maxStepsPerExpert,
          expertTimeoutSeconds: config.expertTimeoutSeconds,
          updatedAt: Date.now(),
        },
        null,
        2,
      ),
      "utf8",
    );
  } catch {
    // ignore write error
  }
  return config;
}

const projFileCache = new Map();

/**
 * 把内存里的 run 账本与 expertChildren 元数据折叠成「一次评审 = 一条三阶段流水线」。
 * 这是面板聚合视图的唯一数据源；历史记录（重启后 meta 丢失）仍由 runs 平铺兜底。
 */
export function buildRunGroups(runs, expertChildren, config = {}) {
  if (!runs || typeof runs.values !== "function") return [];
  const metas = [...expertChildren.values()];
  const maxStepsDefault = config.maxStepsPerExpert ?? 30;

  const stageIdOf = (meta) => {
    if (meta.roleTag === "review") return "review";
    if (meta.roleTag === "final") return "arbiter";
    if (meta.roleTag === "panel") return "draft";
    if (meta.trigger === "followup") return "followup";
    return "draft";
  };

  const groups = [];
  for (const run of runs.values()) {
    const runChildSet = Array.isArray(run.childIds) ? new Set(run.childIds) : null;
    const children =
      run.tier === "followup" && run.followupChild
        ? [run.followupChild]
        : metas.filter((m) =>
            run.tier === "followup"
              ? m.runId === run.runId || (runChildSet && runChildSet.has(m.childId))
              : m.runId === run.runId,
          );
    const byStage = { draft: [], review: [], arbiter: [], followup: [] };
    for (const meta of children) {
      const stage = run.tier === "followup" ? "followup" : stageIdOf(meta);
      (byStage[stage] ?? byStage.draft).push(meta);
    }

    const failoverEventsOf = (meta) =>
      Array.isArray(meta.failoverHistory) ? meta.failoverHistory : meta.failover ? [meta.failover] : [];
    const concluded = (meta) => {
      if (meta.status === "completed") return true;
      if (["aborted", "max-tokens", "max-steps", "timeout"].includes(meta.status)) {
        return meta.emptyConclusion !== true;
      }
      return false;
    };
    const stateOf = (list, optional = false) => {
      if (list.length === 0) return optional ? "skipped" : "pending";
      // A route that failed over is recovered only when the chain ends at a concluded expert.
      const edges = new Map();
      for (const meta of list) {
        for (const event of failoverEventsOf(meta)) {
          if (event?.from && event?.to) edges.set(event.from, event.to);
        }
      }
      const concludedRoutes = new Set(list.filter(concluded).map((meta) => meta.expertRoute));
      const recovered = (meta) => {
        const sources = failoverEventsOf(meta).filter((event) => event?.role === "source" && event.from && event.to);
        let route = sources.length > 0 ? sources[sources.length - 1].to : null;
        const seen = new Set();
        while (route && !seen.has(route)) {
          seen.add(route);
          if (concludedRoutes.has(route)) return true;
          route = edges.get(route);
        }
        return false;
      };
      const relevant = list.filter((meta) => !recovered(meta));
      if (relevant.length === 0) return "done";
      if (relevant.some((meta) => meta.status === "running")) return "running";
      const doneCount = relevant.filter(concluded).length;
      if (doneCount === relevant.length) return "done";
      const errorCount = relevant.filter((meta) => meta.status === "error").length;
      if (doneCount > 0) return "degraded";
      if (errorCount === relevant.length) return "failed";
      if (relevant.some((meta) => meta.status === "interrupted")) return "interrupted";
      return "degraded";
    };

    const stage = (id, label, optional = false) => {
      const list = byStage[id] ?? [];
      return {
        id,
        label,
        state: stateOf(list, optional),
        experts: list.map((meta) => {
          const steps = Number(meta.liveSteps) || Number(meta.lastTelemetry?.steps) || 0;
          const maxSteps = meta.maxSteps ?? maxStepsDefault;
          return {
            childId: meta.childId,
            label: meta.expertLabel,
            route: meta.expertRoute,
            activity: meta.status === "running" ? "running" : meta.status === "completed" ? "completed" : meta.status || "completed",
            steps,
            maxSteps,
            activeWorkMs: Number(meta.activeWorkMs) || 0,
            timeLocked: meta.timeBudgetLocked === true,
            stepLocked: steps >= maxSteps,
            failover: meta.failover ?? null,
            failoverHistory: failoverEventsOf(meta),
            emptyConclusion: meta.emptyConclusion === true,
            stageLabel: meta.stageLabel,
          };
        }),
      };
    };

    const followup = run.tier === "followup";
    const stages = followup
      ? [stage("followup", "多轮追问")]
      : [
          stage("draft", "独立取证"),
          stage("review", "交叉互审"),
          stage("arbiter", "终裁定稿", run.tier === "review_no_arbiter"),
        ];

    const anyRunning = children.some((m) => m.status === "running");
    const nonSkippedStages = stages.filter((s) => s.state !== "skipped" && s.state !== "pending");
    const anyInterrupted =
      run.status === "interrupted" || nonSkippedStages.some((s) => s.state === "interrupted");
    const failoverEvents = new Set();
    for (const meta of children) {
      for (const event of failoverEventsOf(meta)) {
        if (event?.from && event?.to) failoverEvents.add(`${event.from}->${event.to}@${event.at || ""}`);
      }
    }
    groups.push({
      runId: run.runId,
      sessionId: run.parentId,
      tier: run.tier,
      summary: run.summary || "",
      // 流水线自身的结局是权威：部分子专家成功也不能把失败/收尾/进行中的 run 说成完成。
      status:
        run.status === "error"
          ? "error"
          : run.status === "running" || anyRunning
            ? "running"
            : anyInterrupted
              ? "interrupted"
              : "completed",
      startedAt: run.startedAt,
      finishedAt: run.finishedAt ?? null,
      experts: run.experts,
      childIds: run.childIds,
      stages,
      failoverCount: failoverEvents.size,
      timeLocked: children.some((m) => m.timeBudgetLocked === true),
      stepLocked: children.some((m) => {
        const steps = Number(m.liveSteps) || Number(m.lastTelemetry?.steps) || 0;
        return steps >= (m.maxSteps ?? maxStepsDefault);
      }),
      ...(run.followupChild
        ? {
            finalText: run.followupChild.responsePreview || "",
            promptText: run.followupChild.promptPreview || "",
            tokens: Number(run.followupChild.lastTelemetry?.totalTokens) || 0,
            currentTool: run.followupChild.status === "running" ? run.followupChild.currentTool || "" : "",
          }
        : {}),
    });
  }
  return groups.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
}

function loadAllProjCaches() {
  const dir = path.join(dshRootDir(), "storages", "session_projcache", "sessions");
  if (!fs.existsSync(dir)) return new Map();
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  } catch {
    return new Map();
  }
  const byId = new Map();
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const id = file.slice(0, -5);
    try {
      const st = fs.statSync(fullPath);
      const cached = projFileCache.get(id);
      if (cached && cached.mtimeMs === st.mtimeMs) {
        byId.set(id, cached.data);
        continue;
      }
      const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
      const rec = parsed?.record ?? {};
      const entry = {
        id,
        mtimeMs: st.mtimeMs,
        createdAt: rec.identity?.createdAt ?? 0,
        cwd: rec.identity?.cwd ?? "",
        rows: rec.rows ?? {},
      };
      projFileCache.set(id, { mtimeMs: st.mtimeMs, data: entry });
      byId.set(id, entry);
    } catch {
      // ignore unreadable cache file
    }
  }
  return byId;
}

async function buildStateSnapshot(ctx, { config, expertChildren, runs }) {
  const byId = loadAllProjCaches();
  const liveAgents = ctx.get("agents");
  const runMap = new Map();
  const timeoutMs = (config.expertTimeoutSeconds ?? 1800) * 1000;

  const budgetOf = (meta, steps) => {
    const maxSteps = meta?.maxSteps ?? config.maxStepsPerExpert ?? 30;
    const activeWorkMs = Number(meta?.activeWorkMs) || Number(meta?.lastTelemetry?.activeWorkMs) || 0;
    return {
      maxSteps,
      nudgeAt: Math.max(3, Math.floor(maxSteps * 0.6)),
      timeoutMs,
      activeWorkMs,
      timeLocked: meta?.timeBudgetLocked === true,
      stepLocked: steps >= maxSteps,
    };
  };

  for (const [parentId, parentRec] of byId.entries()) {
    const catValues = parentRec.rows?.subagentCatalog?.val?.head?.values;
    if (!Array.isArray(catValues)) continue;
    const parentTitle = parentRec.rows?.title?.val || parentId.slice(0, 8);
    const parentTeam = parentRec.rows?.agentTeam?.val ?? {};
    const teamMembers = Array.isArray(parentTeam.members) ? parentTeam.members : [];
    const teamTasks = Array.isArray(parentTeam.tasks) ? parentTeam.tasks : [];

    for (const item of catValues) {
      const label = item?.label;
      const childId = item?.childId ?? item?.id;
      if (typeof label !== "string" || !label.startsWith(LABEL_PREFIX) || !childId) continue;
      const childRec = byId.get(childId);
      const childRows = childRec?.rows ?? {};
      const stats = childRows.sessionStats?.val ?? {};
      const usage = childRows.tokenUsage?.val?.totals ?? {};
      const timing = childRows.subagentTiming?.val ?? {};
      const modelSel = childRows.modelSelection?.val?.lastUsed ?? {};
      const outline = Array.isArray(childRows.turnOutline?.val?.turns) ? childRows.turnOutline.val.turns : [];
      const lastTurn = outline.length > 0 ? outline[outline.length - 1] : null;

      const liveChild = liveAgents?.get(childId);
      const meta = expertChildren.get(childId);
      const followupActive = meta?.activeFollowup?.status === "running";
      const isRunning = !followupActive && (liveChild?.status === "running" || meta?.status === "running");

      const steps = Math.max(Number(stats.steps) || 0, Number(meta?.liveSteps) || 0);
      const turns = Number(stats.turns) || outline.length || 1;
      const totalTokens =
        (Number(usage.uncachedInputTokens) || 0) +
        (Number(usage.outputTokens) || 0) +
        (Number(usage.cacheReadTokens) || 0) +
        (Number(usage.cacheWriteTokens) || 0);
      const outputTokens = Number(usage.outputTokens) || 0;
      const durationMs =
        Number(timing.settledMs) ||
        (Number(stats.llmMs) || 0) + (Number(stats.toolMs) || 0) ||
        (meta?.startedAt ? Date.now() - meta.startedAt : 0);

      const member = teamMembers.find((m) => m && m.id === childId);
      const memberName = meta?.memberName || member?.name || "";
      const tasks = teamTasks
        .filter((t) => t && (t.ownerId === childId || (memberName && t.ownerName === memberName)))
        .map((t) => ({ id: t.id, status: t.status, subject: t.subject }));

      const route =
        meta?.expertRoute ||
        (modelSel.provider && modelSel.model ? `${modelSel.provider}/${modelSel.model}` : modelSel.model || "");

      runMap.set(childId, {
        childId,
        runId: meta?.runId || "",
        sessionId: parentId,
        sessionTitle: String(parentTitle),
        summary: meta?.runSummary || "",
        cwd: parentRec.cwd || childRec?.cwd || "",
        activity: isRunning ? "running" : meta?.status === "error" ? "error" : meta?.status === "interrupted" ? "interrupted" : "completed",
        mode: item.mode ?? "continuable",
        createdAt: Number(item.childCreatedAt ?? item.createdAt ?? childRec?.createdAt) || 0,
        ...parseRunLabel(label),
        route,
        steps,
        maxSteps: meta?.maxSteps ?? config.maxStepsPerExpert ?? 30,
        currentTool: isRunning ? (meta?.currentTool || "") : "",
        turns,
        totalTokens,
        outputTokens,
        durationMs,
        completed: !isRunning && steps > 0,
        promptPreview: typeof lastTurn?.prompt === "string" ? lastTurn.prompt : "",
        responsePreview: meta?.finalResponsePreview || (typeof lastTurn?.response === "string" ? lastTurn.response : ""),
        teamMemberName: memberName,
        teamTasks: tasks,
        startedAt: meta?.startedAt || Number(item.childCreatedAt ?? item.createdAt ?? childRec?.createdAt) || 0,
        stage: meta?.roleTag === "review" ? "review" : meta?.roleTag === "final" ? "arbiter" : meta?.trigger === "followup" ? "followup" : "draft",
        budget: budgetOf(meta, steps),
        failover: meta?.failover ?? null,
        failoverHistory: Array.isArray(meta?.failoverHistory) ? meta.failoverHistory : meta?.failover ? [meta.failover] : [],
        timeLocked: meta?.timeBudgetLocked === true,
        emptyConclusion: meta?.emptyConclusion === true,
      });
    }
  }

  for (const [childId, meta] of expertChildren.entries()) {
    if (runMap.has(childId)) continue;
    const liveChild = liveAgents?.get(childId);
    const followupActive = meta?.activeFollowup?.status === "running";
    const isRunning = !followupActive && (liveChild?.status === "running" || meta.status === "running");
    const t = meta.lastTelemetry ?? {};
    runMap.set(childId, {
      childId,
      runId: meta.runId || "",
      sessionId: meta.rootId || meta.parentId,
      sessionTitle: (meta.rootId || meta.parentId || "").slice(0, 8),
      summary: meta.runSummary || "",
      cwd: "",
      activity: isRunning ? "running" : (meta.status || "completed"),
      mode: "continuable",
      createdAt: meta.startedAt || Date.now(),
      tier: meta.roleTag === "review" ? "互审" : meta.roleTag === "final" ? "终裁" : "会诊",
      expert: meta.expertLabel || "专家",
      route: meta.expertRoute || "",
      steps: t.steps || meta.liveSteps || 0,
      maxSteps: meta.maxSteps ?? config.maxStepsPerExpert ?? 30,
      currentTool: isRunning ? (meta.currentTool || "") : "",
      turns: t.turns || 1,
      totalTokens: t.totalTokens || 0,
      outputTokens: t.outputTokens || 0,
      durationMs: t.durationMs || (meta.startedAt ? Date.now() - meta.startedAt : 0),
      completed: !isRunning,
      promptPreview: "",
      responsePreview: meta.finalResponsePreview || "",
      teamMemberName: meta.memberName || "",
      teamTasks: meta.taskId ? [{ id: meta.taskId, status: isRunning ? "in_progress" : "completed", subject: meta.stageLabel }] : [],
      startedAt: meta.startedAt || 0,
      stage: meta.roleTag === "review" ? "review" : meta.roleTag === "final" ? "arbiter" : meta.trigger === "followup" ? "followup" : "draft",
      budget: budgetOf(meta, t.steps || meta.liveSteps || 0),
      failover: meta.failover ?? null,
      failoverHistory: Array.isArray(meta.failoverHistory) ? meta.failoverHistory : meta.failover ? [meta.failover] : [],
      timeLocked: meta.timeBudgetLocked === true,
      emptyConclusion: meta.emptyConclusion === true,
    });
  }

  const runRows = [...runMap.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, 100);
  const runGroups = buildRunGroups(runs, expertChildren, config);

  const activeSessions = [];
  for (const root of liveAgents?.roots?.() ?? []) {
    const rec = byId.get(root.id);
    const curModel = root.model?.current?.() ?? {};
    activeSessions.push({
      id: root.id,
      title: rec?.rows?.title?.val || root.id.slice(0, 8),
      cwd: root.session?.header?.cwd || rec?.cwd || "",
      status: root.status,
      provider: curModel.provider || "",
      model: curModel.model || "",
      reasoningEffort: curModel.reasoningEffort || "",
    });
  }

  return {
    runs: runRows,
    runGroups,
    activeSessions,
    config: {
      enableArbiter: config.enableArbiter !== false,
      finalAuto: config.finalAuto === true,
      finalExpert: config.finalExpert,

      workerModel: config.workerModel ?? null,
      panelists: config.panelists,
      reviewerAuto: config.reviewerAuto === true,
      reviewer: config.reviewer,

      requireApproval: config.requireApproval,

      maxStepsPerExpert: config.maxStepsPerExpert,
      expertTimeoutSeconds: config.expertTimeoutSeconds,
    },
  };
}

function loadChildDetail(childId, expertChildren) {
  let events = [];
  const meta = expertChildren.get(childId);
  if (meta?.session && typeof meta.session.snapshotEvents === "function") {
    events = meta.session.snapshotEvents();
  } else {
    const sessionsBase = path.join(dshRootDir(), "sessions");
    if (fs.existsSync(sessionsBase)) {
      for (const wsDir of fs.readdirSync(sessionsBase)) {
        const zstFile = path.join(sessionsBase, wsDir, childId, "session.v4.jsonl.zstd");
        if (fs.existsSync(zstFile)) {
          try {
            const raw = zlib.zstdDecompressSync(fs.readFileSync(zstFile)).toString("utf8");
            events = raw.trim().split("\n").map((l) => JSON.parse(l));
          } catch {
            events = [];
          }
          break;
        }
      }
    }
  }

  let promptText = "";
  let responseText = "";
  const timeline = [];
  const filesRead = new Set();
  const filesWritten = new Set();
  const toolCounts = {};
  let currentStep = 0;

  for (const ev of events) {
    if (!ev || typeof ev !== "object") continue;
    if (ev.type === "step/start") {
      currentStep = ev.data?.step ?? currentStep + 1;
    } else if (ev.type === "user/message") {
      const sk = ev.data?.source?.kind;
      if (!promptText && (!sk || sk === "user")) {
        const txt = (ev.data?.content ?? []).filter((b) => b?.type === "text").map((b) => b.text).join("\n\n");
        if (txt && !txt.startsWith("<system-reminder>") && !txt.startsWith("<hindsight_")) {
          promptText = txt;
        }
      }
    } else if (ev.type === "assistant/message") {
      const content = ev.data?.message?.content ?? [];
      const txt = content.filter((b) => b?.type === "text").map((b) => b.text).join("\n\n").trim();
      if (txt) responseText = txt;
    } else if (ev.type === "tool/call") {
      const name = String(ev.data?.name ?? "tool");
      toolCounts[name] = (toolCounts[name] ?? 0) + 1;
      let args = {};
      try {
        args = typeof ev.data?.arguments === "string" ? JSON.parse(ev.data.arguments) : (ev.data?.arguments ?? {});
      } catch {
        args = {};
      }
      let summary = "";
      if (name === "read" || name === "read_image") {
        if (args.file_path) {
          filesRead.add(args.file_path);
          summary = String(args.file_path);
        }
      } else if (name === "write" || name === "edit") {
        if (args.file_path) {
          filesWritten.add(args.file_path);
          summary = String(args.file_path);
        }
      } else if (name === "bash") {
        summary = args.description || String(args.command || "").split(/\r?\n/)[0].slice(0, 100);
      } else if (name === "grep" || name === "glob") {
        summary = `${args.pattern || ""} ${args.path || ""}`.trim();
      } else if (name === "send_message") {
        summary = `→ ${args.target || args.agent_id || "lead"}: ${String(args.message || "").slice(0, 80)}`;
      } else {
        summary = JSON.stringify(args).slice(0, 90);
      }
      timeline.push({
        seq: ev.seq,
        time: ev.time,
        step: currentStep,
        tool: name,
        summary,
      });
    }
  }

  return {
    childId,
    promptText,
    responseText,
    toolCounts,
    filesRead: [...filesRead],
    filesWritten: [...filesWritten],
    timeline: timeline.slice(-60),
    failover: meta?.failover ?? null,
  };
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    const buf = Buffer.from(chunk);
    size += buf.length;
    if (size > maxBytes) throw new Error("Request body too large");
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(payload));
}

export function registerExpertPanelHttp(ctx, { config, expertChildren, manualControllers, handleCommand, runs }) {
  // Load persisted UI settings immediately on plugin activation
  loadPersistedSettings(config);

  ctx.inject(["webServer", "connection"], (webCtx) => {
    webCtx.effect(() =>
      webCtx.webServer.register({
        kind: "prefix",
        path: "/expert-panel",
        handler: async (req, res) => {
          const rejection = webCtx.connection.requestRejection(req);
          if (rejection !== undefined) {
            sendJson(res, rejection, { error: rejection === 401 ? "Unauthorized" : "Forbidden" });
            return;
          }
          const url = new URL(req.url ?? "/", "http://placeholder.invalid");
          if (!url.pathname.startsWith("/expert-panel/api/")) {
            res.writeHead(404);
            res.end();
            return;
          }
          const action = url.pathname.slice("/expert-panel/api/".length);
          try {
            if (req.method === "GET" && action === "state") {
              const snap = await buildStateSnapshot(ctx, { config, expertChildren, runs });
              sendJson(res, 200, snap);
              return;
            }
            if ((req.method === "POST" || req.method === "PUT") && action === "config") {
              const body = await readJsonBody(req);
              savePersistedSettings(config, body);
              sendJson(res, 200, {
                ok: true,
                state: await buildStateSnapshot(ctx, { config, expertChildren, runs }),
              });
              return;
            }
            if (req.method === "GET" && action === "detail") {
              const childId = url.searchParams.get("childId") ?? "";
              if (!childId) {
                sendJson(res, 400, { error: "Missing childId" });
                return;
              }
              sendJson(res, 200, loadChildDetail(childId, expertChildren));
              return;
            }
            if (req.method === "POST" && action === "summon") {
              const body = await readJsonBody(req);
              const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
              const command = typeof body?.command === "string" ? body.command.trim() : "";
              if (!sessionId || !command) {
                sendJson(res, 400, { error: "Missing sessionId or command" });
                return;
              }
              if (typeof handleCommand !== "function") {
                sendJson(res, 501, { error: "当前宿主没有注册 /expert 命令处理器" });
                return;
              }
              let agent;
              try {
                const agents = ctx.get("agents");
                agent = agents?.get?.(sessionId);
                if (!agent && typeof agents?.roots === "function") {
                  agent = [...agents.roots()].find((root) => root?.id === sessionId);
                }
              } catch {
                agent = undefined;
              }
              if (!agent) {
                sendJson(res, 409, {
                  error: "当前会话不在线，无法从面板发起；请在对话中直接输入 @专家 或 /expert。",
                });
                return;
              }
              const result = await handleCommand({ agent, rawInput: command, attachments: [] });
              sendJson(res, 200, {
                ok: result?.kind !== "error",
                kind: result?.kind ?? "success",
                text: result?.text ?? "",
              });
              return;
            }
            if (req.method === "POST" && action === "stop") {
              const body = await readJsonBody(req);
              const { childId, sessionId } = body ?? {};
              let stoppedCount = 0;
              const liveAgents = ctx.get?.("agents");
              const handledChildren = new Set();
              const interruptActiveChild = (cid, meta, fallbackParentId) => {
                if (!cid || handledChildren.has(cid)) return false;
                const liveRunning = liveAgents?.get?.(cid)?.status === "running";
                const followupMeta = meta?.activeFollowup || null;
                if (followupMeta) {
                  if (followupMeta.status !== "running" && !liveRunning) return false;
                  handledChildren.add(cid);
                  const parentId = meta?.rootId || meta?.parentId || fallbackParentId;
                  try {
                    if (parentId) ctx.subagents.interrupt(cid, { kind: "user", parentSessionId: parentId });
                    const resident = ctx.subagents.manager?.resident?.get(cid);
                    if (resident?.handle?.agent) resident.handle.agent.cancel({ kind: "user" });
                    followupMeta.userStopped = true;
                    followupMeta.status = "interrupted";
                    return true;
                  } catch {
                    return false;
                  }
                }
                const childRunning = meta?.status === "running" || liveRunning;
                if (!childRunning) return false;
                handledChildren.add(cid);
                const parentId = meta?.rootId || meta?.parentId || fallbackParentId;
                try {
                  if (parentId) ctx.subagents.interrupt(cid, { kind: "user", parentSessionId: parentId });
                  const resident = ctx.subagents.manager?.resident?.get(cid);
                  if (resident?.handle?.agent) resident.handle.agent.cancel({ kind: "user" });
                  if (meta) {
                    meta.userStopped = true;
                    meta.status = "interrupted";
                  }
                  return true;
                } catch {
                  return false;
                }
              };
              if (childId) {
                const meta = expertChildren.get(childId);
                if (interruptActiveChild(childId, meta, sessionId)) stoppedCount += 1;
              }
              if (sessionId) {
                const ctrls = manualControllers.get(sessionId);
                if (ctrls) {
                  for (const c of ctrls) {
                    c.abort(new Error("Stopped from Expert Panel UI"));
                    stoppedCount += 1;
                  }
                }
                for (const [cid, m] of expertChildren.entries()) {
                  if (m.rootId === sessionId || m.parentId === sessionId) {
                    if (interruptActiveChild(cid, m, sessionId)) stoppedCount += 1;
                  }
                }
              }
              sendJson(res, 200, { ok: true, stoppedCount });
              return;
            }
            sendJson(res, 404, { error: `Unknown endpoint: ${action}` });
          } catch (error) {
            sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
          }
        },
      }),
    );
  });
}
