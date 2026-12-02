import { randomUUID } from "node:crypto";
import {
  BUDGET,
  LABEL_PREFIX,
  extractFailoverEvents,
  parseRunLabel,
  stageIdOf,
  stepNudgeAt,
} from "./contracts.js";
import {
  buildRunGroups,
  clearProjCache,
  loadAllProjCaches,
  loadChildDetail,
  truncateSimple,
} from "./session-analytics.js";

/**
 * Layer 2 — Single Owner of Mutable Runtime State (RunStore).
 *
 * Owns all live in-memory ledgers (`expertChildren`, `runs`, `manualControllers`,
 * `sessionStats`, `childScopedDisposers`), bounded retention policies, stop/cancel
 * coordination, and authoritative state snapshot projection for HTTP & UI.
 */

export function createRunStore(config = {}, initial = {}) {
  /** childSessionId -> expert child metadata */
  const expertChildren = initial.expertChildren instanceof Map ? initial.expertChildren : new Map();
  /** childSessionId -> agent.ctx effect disposer */
  const childScopedDisposers = initial.childScopedDisposers instanceof Map ? initial.childScopedDisposers : new Map();
  /** parentSessionId -> Set<AbortController> for active runs */
  const manualControllers = initial.manualControllers instanceof Map ? initial.manualControllers : new Map();
  /** parentSessionId -> per-session call counters */
  const sessionStats = initial.sessionStats instanceof Map ? initial.sessionStats : new Map();
  /** runId -> run ledger entry */
  const runs = initial.runs instanceof Map ? initial.runs : new Map();

  function statsFor(parentId) {
    let entry = sessionStats.get(parentId);
    if (!entry) {
      entry = { calls: 0, panelRuns: 0, finalRuns: 0, followups: 0 };
      sessionStats.set(parentId, entry);
    }
    return entry;
  }

  function getStats(parentId) {
    return sessionStats.get(parentId) ?? { calls: 0, panelRuns: 0, finalRuns: 0, followups: 0 };
  }

  function beginRun(parentId, tier, experts, summary) {
    const runId = randomUUID().slice(0, 8);
    runs.set(runId, {
      runId,
      parentId,
      tier,
      summary: truncateSimple(summary || "", 180),
      experts: (Array.isArray(experts) ? experts : []).map((expert) => expert.label),
      childIds: [],
      telemetryRecords: [],
      status: "running",
      startedAt: Date.now(),
    });
    return runId;
  }

  function getRun(runId) {
    return runs.get(runId);
  }

  function listRunsForSession(parentId, limit = 6) {
    return [...runs.values()]
      .filter((run) => run.parentId === parentId)
      .sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))
      .slice(0, limit);
  }

  function pruneRuns() {
    while (runs.size > BUDGET.RUN_HISTORY_LIMIT) {
      const sorted = [...runs.values()].sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0));
      const evict = sorted.find((run) => run.status !== "running") ?? sorted[0];
      if (!evict) break;
      runs.delete(evict.runId);
    }
  }

  function endRun(runId, status, telemetryRecords) {
    const run = runs.get(runId);
    if (!run) return;
    run.status = status;
    if (Array.isArray(telemetryRecords)) run.telemetryRecords = telemetryRecords;
    run.finishedAt = Date.now();
    pruneRuns();
  }

  function pruneChildren() {
    if (expertChildren.size <= BUDGET.CHILD_RETENTION_LIMIT) return;
    const activeRunChildIds = new Set();
    for (const run of runs.values()) {
      if (run.status === "running" && Array.isArray(run.childIds)) {
        for (const cid of run.childIds) activeRunChildIds.add(cid);
      }
    }
    const candidates = [...expertChildren.values()]
      .filter(
        (m) =>
          m.status !== "running" &&
          m.activeFollowup?.status !== "running" &&
          !activeRunChildIds.has(m.childId),
      )
      .sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0));

    let excess = expertChildren.size - BUDGET.CHILD_RETENTION_LIMIT;
    for (const meta of candidates) {
      if (excess <= 0) break;
      expertChildren.delete(meta.childId);
      const disposer = childScopedDisposers.get(meta.childId);
      if (disposer) {
        childScopedDisposers.delete(meta.childId);
        try {
          disposer();
        } catch {
          /* ignore */
        }
      }
      excess -= 1;
    }
  }

  function registerChild(meta) {
    expertChildren.set(meta.childId, meta);
    const run = runs.get(meta.runId);
    if (run && !run.childIds.includes(meta.childId)) {
      run.childIds.push(meta.childId);
    }
    pruneChildren();
    return meta;
  }

  function hasChild(childId) {
    return expertChildren.has(childId);
  }

  function getChild(childId) {
    return expertChildren.get(childId);
  }

  function listChildrenForSession(rootId, limit = 8) {
    return [...expertChildren.values()]
      .filter((m) => m.rootId === rootId || m.parentId === rootId)
      .sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))
      .slice(0, limit);
  }

  /**
   * Resolve an existing continuable expert child session by memberName, childId prefix,
   * expert label, or "last" (most recent expert in this root session).
   */
  function resolveExistingChild(rootId, targetSpec) {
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

  function isRunStopped(runId, signal) {
    if (signal?.aborted) return true;
    const currentRun = runs.get(runId);
    if (!currentRun) return false;
    for (const cid of currentRun.childIds) {
      const m = expertChildren.get(cid);
      if (m && (m.userStopped || m.status === "interrupted")) return true;
    }
    return false;
  }

  function trackController(sessionId, controller) {
    let set = manualControllers.get(sessionId);
    if (!set) {
      set = new Set();
      manualControllers.set(sessionId, set);
    }
    set.add(controller);
    return () => {
      set.delete(controller);
      if (set.size === 0 && manualControllers.get(sessionId) === set) {
        manualControllers.delete(sessionId);
      }
    };
  }

  function setChildDisposer(childId, disposer) {
    const prev = childScopedDisposers.get(childId);
    if (prev) {
      try {
        prev();
      } catch {
        /* ignore */
      }
    }
    childScopedDisposers.set(childId, disposer);
  }

  function disposeAgent(agentId) {
    const disposeScoped = childScopedDisposers.get(agentId);
    if (disposeScoped) {
      childScopedDisposers.delete(agentId);
      try {
        disposeScoped();
      } catch {
        /* ignore */
      }
    }
    // Keep expertChildren metadata when a child parks idle so coldResume follow-ups
    // preserve persona and guards; abort any controllers owned by a disposed parent.
    const controllers = manualControllers.get(agentId);
    if (controllers) {
      manualControllers.delete(agentId);
      for (const controller of controllers) {
        controller.abort(new Error("parent agent disposed"));
      }
    }
  }

  function disposeAll() {
    for (const disposeScoped of childScopedDisposers.values()) {
      try {
        disposeScoped();
      } catch {
        /* ignore */
      }
    }
    childScopedDisposers.clear();
    expertChildren.clear();
    runs.clear();
    sessionStats.clear();
    for (const controllers of manualControllers.values()) {
      for (const controller of controllers) {
        controller.abort(new Error("expert-panel plugin unloaded"));
      }
    }
    manualControllers.clear();
    clearProjCache();
  }

  function stopChild(ctx, childId, fallbackParentId, handledChildren = new Set()) {
    if (!childId || handledChildren.has(childId)) return false;
    const meta = expertChildren.get(childId);
    const liveAgents = ctx?.get?.("agents");
    const liveRunning = liveAgents?.get?.(childId)?.status === "running";
    const followupMeta = meta?.activeFollowup || null;

    if (followupMeta) {
      if (followupMeta.status !== "running" && !liveRunning) return false;
      handledChildren.add(childId);
      const parentId = meta?.rootId || meta?.parentId || fallbackParentId;
      try {
        if (parentId) ctx.subagents?.interrupt?.(childId, { kind: "user", parentSessionId: parentId });
        const resident = ctx.subagents?.manager?.resident?.get(childId);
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
    handledChildren.add(childId);
    const parentId = meta?.rootId || meta?.parentId || fallbackParentId;
    try {
      if (parentId) ctx.subagents?.interrupt?.(childId, { kind: "user", parentSessionId: parentId });
      const resident = ctx.subagents?.manager?.resident?.get(childId);
      if (resident?.handle?.agent) resident.handle.agent.cancel({ kind: "user" });
      if (meta) {
        meta.userStopped = true;
        meta.status = "interrupted";
      }
      return true;
    } catch {
      return false;
    }
  }

  function stop({ ctx, childId, sessionId }) {
    let stoppedCount = 0;
    const handledChildren = new Set();
    if (childId && stopChild(ctx, childId, sessionId, handledChildren)) {
      stoppedCount += 1;
    }
    if (sessionId) {
      const ctrls = manualControllers.get(sessionId);
      if (ctrls) {
        for (const controller of [...ctrls]) {
          controller.abort(new Error("Stopped from Expert Panel UI"));
          stoppedCount += 1;
        }
      }
      for (const [cid, meta] of expertChildren.entries()) {
        if (meta.rootId === sessionId || meta.parentId === sessionId) {
          if (stopChild(ctx, cid, sessionId, handledChildren)) stoppedCount += 1;
        }
      }
    }
    return stoppedCount;
  }

  function loadDetail(childId) {
    return loadChildDetail(childId, expertChildren);
  }

  function buildStateSnapshot(ctx) {
    const byId = loadAllProjCaches();
    const liveAgents = ctx?.get?.("agents");
    const runMap = new Map();
    const defaultMaxSteps = config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS;
    const timeoutMs = (config.expertTimeoutSeconds ?? BUDGET.DEFAULT_TIMEOUT_S) * 1000;

    const budgetOf = (meta, steps) => {
      const maxSteps = meta?.maxSteps ?? defaultMaxSteps;
      const activeWorkMs = Number(meta?.activeWorkMs) || Number(meta?.lastTelemetry?.activeWorkMs) || 0;
      return {
        maxSteps,
        nudgeAt: stepNudgeAt(maxSteps),
        timeoutMs,
        activeWorkMs,
        timeLocked: meta?.timeBudgetLocked === true,
        stepLocked: steps >= maxSteps,
      };
    };

    const formatRow = ({
      childId,
      meta,
      sessionId,
      sessionTitle,
      cwd,
      mode,
      createdAt,
      tier,
      expert,
      route,
      steps,
      turns,
      totalTokens,
      outputTokens,
      durationMs,
      completed,
      promptPreview,
      responsePreview,
      teamMemberName,
      teamTasks,
      isRunning,
      activity,
      stageSource,
    }) => ({
      childId,
      runId: meta?.runId || "",
      sessionId,
      sessionTitle,
      summary: meta?.runSummary || "",
      cwd,
      activity,
      mode,
      createdAt,
      tier,
      expert,
      route,
      steps,
      maxSteps: meta?.maxSteps ?? defaultMaxSteps,
      currentTool: isRunning ? meta?.currentTool || "" : "",
      turns,
      totalTokens,
      outputTokens,
      durationMs,
      completed,
      promptPreview,
      responsePreview,
      teamMemberName,
      teamTasks,
      startedAt: meta?.startedAt || createdAt || 0,
      stage: stageIdOf(stageSource),
      budget: budgetOf(meta, steps),
      failover: meta?.failover ?? null,
      failoverHistory: extractFailoverEvents(meta),
      timeLocked: meta?.timeBudgetLocked === true,
      emptyConclusion: meta?.emptyConclusion === true,
    });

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

        const liveChild = liveAgents?.get?.(childId);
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
        const parsedLabel = parseRunLabel(label);
        const createdAt = Number(item.childCreatedAt ?? item.createdAt ?? childRec?.createdAt) || 0;

        runMap.set(
          childId,
          formatRow({
            childId,
            meta,
            sessionId: parentId,
            sessionTitle: String(parentTitle),
            cwd: parentRec.cwd || childRec?.cwd || "",
            mode: item.mode ?? "continuable",
            createdAt,
            tier: parsedLabel.tier,
            expert: parsedLabel.expert,
            route,
            steps,
            turns,
            totalTokens,
            outputTokens,
            durationMs,
            completed: !isRunning && steps > 0,
            promptPreview: typeof lastTurn?.prompt === "string" ? lastTurn.prompt : "",
            responsePreview: meta?.finalResponsePreview || (typeof lastTurn?.response === "string" ? lastTurn.response : ""),
            teamMemberName: memberName,
            teamTasks: tasks,
            isRunning,
            activity: isRunning
              ? "running"
              : meta?.status === "error"
                ? "error"
                : meta?.status === "interrupted"
                  ? "interrupted"
                  : "completed",
            stageSource: meta ?? parsedLabel,
          }),
        );
      }
    }

    for (const [childId, meta] of expertChildren.entries()) {
      if (runMap.has(childId)) continue;
      const liveChild = liveAgents?.get?.(childId);
      const followupActive = meta?.activeFollowup?.status === "running";
      const isRunning = !followupActive && (liveChild?.status === "running" || meta.status === "running");
      const t = meta.lastTelemetry ?? {};
      const steps = t.steps || meta.liveSteps || 0;
      const sessionId = meta.rootId || meta.parentId || "";

      runMap.set(
        childId,
        formatRow({
          childId,
          meta,
          sessionId,
          sessionTitle: sessionId.slice(0, 8),
          cwd: "",
          mode: "continuable",
          createdAt: meta.startedAt || Date.now(),
          tier: meta.roleTag === "review" ? "互审" : meta.roleTag === "final" ? "终裁" : "会诊",
          expert: meta.expertLabel || "专家",
          route: meta.expertRoute || "",
          steps,
          turns: t.turns || 1,
          totalTokens: t.totalTokens || 0,
          outputTokens: t.outputTokens || 0,
          durationMs: t.durationMs || (meta.startedAt ? Date.now() - meta.startedAt : 0),
          completed: !isRunning,
          promptPreview: "",
          responsePreview: meta.finalResponsePreview || "",
          teamMemberName: meta.memberName || "",
          teamTasks: [],
          isRunning,
          activity: isRunning ? "running" : meta.status || "completed",
          stageSource: meta,
        }),
      );
    }

    const runRows = [...runMap.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, BUDGET.SNAPSHOT_ROW_LIMIT);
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

  return {
    statsFor,
    getStats,
    beginRun,
    getRun,
    listRunsForSession,
    endRun,
    registerChild,
    hasChild,
    getChild,
    listChildrenForSession,
    resolveExistingChild,
    isRunStopped,
    trackController,
    setChildDisposer,
    disposeAgent,
    disposeAll,
    stopChild,
    stop,
    loadDetail,
    buildStateSnapshot,
  };
}
