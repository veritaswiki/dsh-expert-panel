import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {
  BUDGET,
  LABEL_PREFIX,
  applySettingsPatch,
  computeStageState,
  countFailovers,
  extractFailoverEvents,
  parseRunLabel,
  stageIdOf,
  stepNudgeAt,
} from "./lib/contracts.js";
import { dshRootDir, loadPersistedSettings, savePersistedSettings } from "./lib/config-store.js";

export { applySettingsPatch, loadPersistedSettings, savePersistedSettings };

const projFileCache = new Map();

/**
 * 把内存里的 run 账本与 expertChildren 元数据折叠成「一次评审 = 一条三阶段流水线」。
 * 这是面板聚合视图的唯一数据源；历史记录（重启后 meta 丢失）仍由 runs 平铺兜底。
 */
export function buildRunGroups(runs, expertChildren, config = {}) {
  if (!runs || typeof runs.values !== "function") return [];
  const metas = [...expertChildren.values()];
  const maxStepsDefault = config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS;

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

    const stage = (id, label, optional = false) => {
      const list = byStage[id] ?? [];
      return {
        id,
        label,
        state: computeStageState(list, optional),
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
            failoverHistory: extractFailoverEvents(meta),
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
      failoverCount: countFailovers(children),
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
  const timeoutMs = (config.expertTimeoutSeconds ?? BUDGET.DEFAULT_TIMEOUT_S) * 1000;

  const budgetOf = (meta, steps) => {
    const maxSteps = meta?.maxSteps ?? config.maxStepsPerExpert ?? BUDGET.DEFAULT_STEPS;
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
