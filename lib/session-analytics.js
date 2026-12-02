import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {
  BUDGET,
  computeStageState,
  countFailovers,
  dedupeFailoverEvents,
  extractFailoverEvents,
  isValidChildId,
  stageIdOf,
  routeOf,
} from "./contracts.js";
import { dshRootDir } from "./config-store.js";

/**
 * Layer 1 — Session Event Analytics, Projection Cache & Telemetry Projection.
 *
 * Single Source of Truth for:
 * - reading and summarizing DSH session event streams (in-memory & archived zstd),
 * - parsing tool calls into file/command telemetry & timeline items,
 * - computing run groups and markdown telemetry ledgers,
 * - mtime-cached session_projcache loading with deleted-file eviction.
 */

const projFileCache = new Map();

export function clearProjCache() {
  projFileCache.clear();
}

export function truncateText(text, maxChars = 600) {
  if (typeof text !== "string") return "";
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars)}… [截断 ${cleaned.length - maxChars} 字]`;
}

export function truncateSimple(text, maxChars = 200) {
  if (typeof text !== "string") return "";
  const cleaned = text.trim();
  return cleaned.length <= maxChars ? cleaned : `${cleaned.slice(0, maxChars - 1)}…`;
}

export function extractTextFromBlocks(blocks) {
  if (!Array.isArray(blocks)) return "";
  return blocks
    .filter((block) => block && block.type === "text" && typeof block.text === "string")
    .map((block) => block.text.trim())
    .filter((part) => part.length > 0)
    .join("\n\n");
}

export function formatDurationSec(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m${s > 0 ? `${s}s` : ""}`;
}

export function formatTokensCompact(n) {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

/**
 * Unified tool/call event parser shared by both telemetry extraction and
 * child detail timeline projection.
 */
export function parseToolCallInfo(eventData, fallbackName = "tool") {
  const name = String(eventData?.name ?? fallbackName);
  let args = {};
  try {
    args = typeof eventData?.arguments === "string" ? JSON.parse(eventData.arguments) : (eventData?.arguments ?? {});
  } catch {
    args = {};
  }
  if (!args || typeof args !== "object" || Array.isArray(args)) args = {};

  let fileRead = "";
  let fileWritten = "";
  let searchPath = "";
  let bashEntry = "";
  let summary = "";

  if (name === "read" || name === "read_image") {
    if (typeof args.file_path === "string" && args.file_path.trim()) {
      fileRead = args.file_path.trim();
      summary = fileRead;
    }
  } else if (name === "write" || name === "edit") {
    if (typeof args.file_path === "string" && args.file_path.trim()) {
      fileWritten = args.file_path.trim();
      summary = fileWritten;
    }
  } else if (name === "grep" || name === "glob") {
    if (typeof args.path === "string" && args.path.trim()) {
      searchPath = args.path.trim();
    }
    summary = `${args.pattern || ""} ${args.path || ""}`.trim();
  } else if (name === "bash") {
    const desc = typeof args.description === "string" ? args.description.trim() : "";
    const firstLine = typeof args.command === "string" ? args.command.trim().split(/\r?\n/)[0] : "";
    const cmdShort = firstLine.slice(0, 90);
    if (desc || cmdShort) {
      bashEntry = desc ? `${desc} (\`${cmdShort}\`)` : `\`${cmdShort}\``;
    }
    summary = desc || firstLine.slice(0, 100);
  } else if (name === "send_message") {
    summary = `→ ${args.target || args.agent_id || "lead"}: ${String(args.message || "").slice(0, 80)}`;
  } else {
    summary = JSON.stringify(args).slice(0, 90);
  }

  return { name, args, fileRead, fileWritten, searchPath, bashEntry, summary };
}

/**
 * Compact, high-signal digest of recent session activity so experts see both
 * recent completed turns and the in-flight turn without burning quota on the
 * whole raw log.
 */
export function buildLiveSessionDigest(session, maxItems = BUDGET.MAX_DIGEST_EVENTS, excludeToolName = "consult_expert_panel") {
  if (!session || typeof session.snapshotEvents !== "function") return "（无法读取当前会话历史摘要）";
  const events = session.snapshotEvents();
  const items = [];

  for (let i = events.length - 1; i >= 0 && items.length < maxItems; i--) {
    const ev = events[i];
    if (!ev || typeof ev !== "object") continue;

    if (ev.type === "user/message") {
      const msg = ev.data;
      const sourceKind = msg?.source?.kind ?? "";
      if (
        sourceKind === "runtime-context" ||
        sourceKind === "model-selection" ||
        sourceKind === "user-approval" ||
        sourceKind === "time-context" ||
        sourceKind.startsWith("plugin:")
      ) {
        continue;
      }
      const text = extractTextFromBlocks(msg?.content);
      if (!text || text.startsWith("<system-reminder>") || text.startsWith("<hindsight_")) continue;
      const tag =
        sourceKind === "agent-message" || sourceKind === "team-message"
          ? `队友/子代理消息 (seq ${ev.seq})`
          : `用户 (seq ${ev.seq})`;
      items.push(`[${tag}]：${truncateText(text, 500)}`);
    } else if (ev.type === "assistant/message") {
      const msg = ev.data?.message;
      const text = extractTextFromBlocks(msg?.content);
      const toolCalls = Array.isArray(msg?.content)
        ? msg.content.filter((b) => b && b.type === "tool-call" && b.name !== excludeToolName).map((b) => b.name)
        : [];
      if (!text && toolCalls.length === 0) continue;
      const modelTag = msg?.source?.model ? ` (${msg.source.model})` : "";
      const toolNote = toolCalls.length > 0 ? ` [调用工具: ${toolCalls.join(", ")}]` : "";
      items.push(`[助手${modelTag} (seq ${ev.seq})]${toolNote}：${truncateText(text || "(仅工具调用)", 500)}`);
    } else if (ev.type === "tool/result") {
      const isErr = ev.data?.message?.isError === true || ev.data?.error !== undefined;
      if (!isErr) continue;
      const errText = extractTextFromBlocks(ev.data?.message?.content) || ev.data?.error?.message || "unknown error";
      items.push(`[工具报错 (seq ${ev.seq})]：${truncateText(errText, 450)}`);
    }
  }

  if (items.length === 0) return "（当前会话尚无有效的历史交互记录）";
  return items.reverse().join("\n\n");
}

export function extractChildTelemetry(meta) {
  const empty = {
    steps: 0,
    turns: 0,
    durationMs: meta?.startedAt ? Math.max(0, Date.now() - meta.startedAt) : 0,
    activeWorkMs: meta?.activeWorkMs ?? 0,
    totalTools: 0,
    toolCounts: {},
    filesRead: [],
    filesWritten: [],
    bashCommands: [],
    teamMessagesSent: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    totalTokens: 0,
    failover: meta?.failover ?? null,
    failoverHistory: extractFailoverEvents(meta),
  };
  const session = meta?.session;
  if (!session || typeof session.snapshotEvents !== "function") return empty;

  const events = session.snapshotEvents(meta.startSeq ?? 0);
  const toolCounts = {};
  const filesRead = new Set();
  const filesWritten = new Set();
  const bashCommands = [];
  let steps = 0;
  let turns = 0;
  let totalTools = 0;
  let teamMessagesSent = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheReadTokens = 0;
  let totalTokens = 0;

  for (const ev of events) {
    if (!ev || typeof ev !== "object") continue;
    if (ev.type === "turn/start") turns += 1;
    else if (ev.type === "step/start") steps += 1;
    else if (ev.type === "assistant/message") {
      const usage = ev.data?.usage;
      if (usage && typeof usage === "object") {
        inputTokens += Number(usage.inputTokens) || 0;
        outputTokens += Number(usage.outputTokens) || 0;
        cacheReadTokens += Number(usage.cacheReadTokens) || 0;
        totalTokens +=
          Number(usage.totalTokens) || (Number(usage.inputTokens) || 0) + (Number(usage.outputTokens) || 0);
      }
    } else if (ev.type === "tool/call") {
      const parsed = parseToolCallInfo(ev.data, "unknown");
      totalTools += 1;
      toolCounts[parsed.name] = (toolCounts[parsed.name] ?? 0) + 1;
      if (parsed.name === "send_message") teamMessagesSent += 1;
      if (parsed.fileRead) filesRead.add(parsed.fileRead);
      if (parsed.fileWritten) filesWritten.add(parsed.fileWritten);
      if (parsed.searchPath) filesRead.add(parsed.searchPath);
      if (parsed.bashEntry) bashCommands.push(parsed.bashEntry);
    }
  }

  return {
    steps,
    turns: Math.max(1, turns),
    durationMs: meta?.startedAt ? Math.max(0, Date.now() - meta.startedAt) : 0,
    activeWorkMs: meta?.activeWorkMs ?? 0,
    totalTools,
    toolCounts,
    filesRead: [...filesRead],
    filesWritten: [...filesWritten],
    bashCommands: bashCommands.slice(0, 12),
    teamMessagesSent,
    inputTokens,
    outputTokens,
    cacheReadTokens,
    totalTokens,
    failover: meta?.failover ?? null,
    failoverHistory: extractFailoverEvents(meta),
  };
}

export function collectRecordFailovers(records) {
  const flat = [];
  for (const rec of Array.isArray(records) ? records : []) {
    if (!rec || typeof rec !== "object") continue;
    const direct = extractFailoverEvents(rec);
    if (direct.length > 0) flat.push(rec);
    else if (rec.telemetry) flat.push(rec.telemetry);
  }
  return dedupeFailoverEvents(flat);
}

export function formatTelemetryLedger(records) {
  if (!Array.isArray(records) || records.length === 0) return "";
  const rows = [
    `## 📊 专家团实际工作取证账本（不可伪造 · 源自子会话真实事件流）`,
    "",
    `| 阶段 / 角色 | 专家模型 | 编队代号 (\`target\`) | 共享任务 | 步数 / 耗时（有效工时） | Token 消耗 (总/输出) | 工具调用明细 | 实际读写文件 / 关键操作 |`,
    `|---|---|---|---|---|---|---|---|`,
  ];

  for (const rec of records) {
    const t = rec.telemetry ?? {};
    const toolSummary =
      Object.entries(t.toolCounts ?? {})
        .map(([k, v]) => `${k}×${v}`)
        .join(", ") || "无工具调用";
    const fileOps = [];
    if (t.filesWritten?.length) {
      fileOps.push(`✏️ 写: ${t.filesWritten.slice(0, 4).map((f) => `\`${f.split("/").pop()}\``).join(", ")}`);
    }
    if (t.filesRead?.length) {
      fileOps.push(`📖 读: ${t.filesRead.slice(0, 4).map((f) => `\`${f.split("/").pop()}\``).join(", ")}`);
    }
    if (!fileOps.length && t.bashCommands?.length) {
      fileOps.push(`💻 命令: ${t.bashCommands.slice(0, 2).join("; ")}`);
    }
    const opsCell = fileOps.join("<br>") || "纯推理分析";

    rows.push(
      `| ${rec.stageLabel || "会诊"} | **${rec.expert.label}**<br>\`${routeOf(rec.expert)}\` | ${rec.memberName ? `\`${rec.memberName}\`` : `\`${rec.childId.slice(0, 8)}\``} | ${rec.taskId ? `\`${rec.taskId}\`` : "—"} | ${t.steps ?? 0} 步 / ${formatDurationSec(t.durationMs)}（${formatDurationSec(t.activeWorkMs)}） | ${formatTokensCompact(t.totalTokens)} / ${formatTokensCompact(t.outputTokens)} | ${toolSummary} | ${opsCell} |`,
    );
  }

  const failovers = collectRecordFailovers(records);
  if (failovers.length > 0) {
    rows.push("");
    for (const fo of failovers) {
      rows.push(
        `- **路由灾备**：\`${fo.from}\` 首步无输出（${fo.reason || "error"}），已自动切换至 \`${fo.to}\` 继续。`,
      );
    }
  }

  return rows.join("\n");
}

/**
 * 把内存里的 run 账本与 expertChildren 元数据折叠成「一次评审 = 一条三阶段流水线」。
 * 这是面板聚合视图的唯一数据源；历史记录（重启后 meta 丢失）仍由 runs 平铺兜底。
 */
export function buildRunGroups(runs, expertChildren, config = {}) {
  if (!runs || typeof runs.values !== "function") return [];
  const metas = expertChildren && typeof expertChildren.values === "function" ? [...expertChildren.values()] : [];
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
            activity:
              meta.status === "running"
                ? "running"
                : meta.status === "completed"
                  ? "completed"
                  : meta.status || "completed",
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

export function loadAllProjCaches() {
  const dir = path.join(dshRootDir(), "storages", "session_projcache", "sessions");
  if (!fs.existsSync(dir)) {
    projFileCache.clear();
    return new Map();
  }
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  } catch {
    return new Map();
  }
  const byId = new Map();
  const seenIds = new Set();
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const id = file.slice(0, -5);
    seenIds.add(id);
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
  // Prune entries whose projection cache files were deleted on disk.
  for (const cachedId of projFileCache.keys()) {
    if (!seenIds.has(cachedId)) projFileCache.delete(cachedId);
  }
  return byId;
}

export function loadChildDetail(childId, expertChildren) {
  if (!isValidChildId(childId)) {
    return {
      childId: String(childId || ""),
      promptText: "",
      responseText: "",
      toolCounts: {},
      filesRead: [],
      filesWritten: [],
      timeline: [],
      failover: null,
    };
  }

  let events = [];
  const meta = expertChildren?.get?.(childId);
  if (meta?.session && typeof meta.session.snapshotEvents === "function") {
    events = meta.session.snapshotEvents();
  } else if (typeof zlib.zstdDecompressSync === "function") {
    const sessionsBase = path.join(dshRootDir(), "sessions");
    if (fs.existsSync(sessionsBase)) {
      let wsDirs = [];
      try {
        wsDirs = fs.readdirSync(sessionsBase);
      } catch {
        wsDirs = [];
      }
      for (const wsDir of wsDirs) {
        const zstFile = path.join(sessionsBase, wsDir, childId, "session.v4.jsonl.zstd");
        if (fs.existsSync(zstFile)) {
          try {
            const raw = zlib.zstdDecompressSync(fs.readFileSync(zstFile)).toString("utf8");
            events = raw
              .trim()
              .split("\n")
              .filter(Boolean)
              .map((line) => JSON.parse(line));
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
        const txt = extractTextFromBlocks(ev.data?.content);
        if (txt && !txt.startsWith("<system-reminder>") && !txt.startsWith("<hindsight_")) {
          promptText = txt;
        }
      }
    } else if (ev.type === "assistant/message") {
      const txt = extractTextFromBlocks(ev.data?.message?.content);
      if (txt) responseText = txt;
    } else if (ev.type === "tool/call") {
      const parsed = parseToolCallInfo(ev.data, "tool");
      toolCounts[parsed.name] = (toolCounts[parsed.name] ?? 0) + 1;
      if (parsed.fileRead) filesRead.add(parsed.fileRead);
      if (parsed.fileWritten) filesWritten.add(parsed.fileWritten);
      timeline.push({
        seq: ev.seq,
        time: ev.time,
        step: currentStep,
        tool: parsed.name,
        summary: parsed.summary,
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
    timeline: timeline.slice(-BUDGET.TIMELINE_LIMIT),
    failover: meta?.failover ?? null,
  };
}
