/**
 * Pure isomorphic domain contracts shared by the DSH host plugin (Node ESM)
 * and the web panel client bundle (assembled deterministically into client.js).
 *
 * Layer 0 invariant: ZERO Node built-in imports and ZERO browser DOM globals.
 * Every shared constant, business rule, status mapping, failover recovery
 * graph, and settings normalization rule lives here as the Single Source of Truth.
 */

export const LABEL_PREFIX = "⚡专家团";

export const BUDGET = Object.freeze({
  MIN_STEPS: 4,
  MAX_STEPS: 90,
  DEFAULT_STEPS: 30,
  STEP_PRESETS: Object.freeze([20, 30, 45, 60, 90]),
  MIN_TIMEOUT_S: 60,
  MAX_TIMEOUT_S: 3600,
  DEFAULT_TIMEOUT_S: 1800,
  TIMEOUT_PRESETS_S: Object.freeze([600, 900, 1200, 1800, 2700]),
  NUDGE_RATIO: 0.6,
  MIN_NUDGE_STEPS: 3,
  TIME_LOCK_RATIO: 0.7,
  APPROVAL_TIMEOUT_S: 240,
  MAX_DIGEST_EVENTS: 16,
  TIMELINE_LIMIT: 60,
  RUN_HISTORY_LIMIT: 50,
  SNAPSHOT_ROW_LIMIT: 100,
  CHILD_RETENTION_LIMIT: 300,
});

export const UNSET_EXPERT = Object.freeze({ label: "未配置", provider: "", model: "" });

export const PIPELINE_STAGES = Object.freeze([
  Object.freeze({
    id: "draft",
    index: 1,
    title: "独立取证",
    short: "取证",
    desc: "多位专家并行只读核查代码与证据",
  }),
  Object.freeze({
    id: "review",
    index: 2,
    title: "交叉互审",
    short: "互审",
    desc: "挑刺、推翻错误假设并收敛方案",
  }),
  Object.freeze({
    id: "arbiter",
    index: 3,
    title: "终裁定稿",
    short: "终裁",
    desc: "输出可直接执行的《裁决与后续工作部署指派单》",
  }),
]);

export const STAGE_BY_ID = Object.freeze(
  Object.fromEntries(PIPELINE_STAGES.map((stage) => [stage.id, stage])),
);

export const STATUS_TEXT = Object.freeze({
  running: "进行中",
  completed: "已完成",
  done: "完成",
  degraded: "部分完成",
  error: "失败",
  failed: "失败",
  interrupted: "已收尾",
  aborted: "已收尾",
  timeout: "超时收口",
  "max-steps": "步数收口",
  "max-tokens": "上限收口",
  skipped: "已关闭",
  pending: "等待",
});

export const CONCLUDED_STATUSES = new Set(["completed", "aborted", "max-tokens", "max-steps", "timeout"]);

export function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function clampSteps(value, fallback = BUDGET.DEFAULT_STEPS) {
  return Number.isInteger(value) && value >= BUDGET.MIN_STEPS && value <= BUDGET.MAX_STEPS
    ? value
    : fallback;
}

export function clampTimeoutSeconds(value, fallback = BUDGET.DEFAULT_TIMEOUT_S) {
  return Number.isInteger(value) && value >= BUDGET.MIN_TIMEOUT_S && value <= BUDGET.MAX_TIMEOUT_S
    ? value
    : fallback;
}

export function stepNudgeAt(maxSteps) {
  const budget = Number(maxSteps) || BUDGET.DEFAULT_STEPS;
  return Math.max(BUDGET.MIN_NUDGE_STEPS, Math.floor(budget * BUDGET.NUDGE_RATIO));
}

export function unconfiguredExpert(label = "未配置") {
  return { label, provider: "", model: "" };
}

export function buildRunLabel(tierWord, expertLabel) {
  return `${LABEL_PREFIX}·${tierWord}·${expertLabel}`;
}

export function parseRunLabel(label, fallbackExpert = "专家") {
  const raw = String(label || "");
  if (raw.startsWith(LABEL_PREFIX)) {
    const parts = raw
      .slice(LABEL_PREFIX.length)
      .split("·")
      .map((part) => part.trim())
      .filter(Boolean);
    return { tier: parts[0] || "会诊", expert: parts.slice(1).join(" · ") || fallbackExpert };
  }
  const tier = raw.includes("终裁")
    ? "终裁"
    : raw.includes("互审")
      ? "互审"
      : raw.includes("追问")
        ? "追问"
        : "会诊";
  return { tier, expert: raw || fallbackExpert };
}

export function stageIdOf(input) {
  if (!input) return "draft";
  if (typeof input === "string") {
    if (input === "draft" || input === "review" || input === "arbiter" || input === "followup") return input;
    if (input === "final" || input.includes("终裁")) return "arbiter";
    if (input.includes("互审")) return "review";
    if (input.includes("追问")) return "followup";
    return "draft";
  }
  const tag = String(input.roleTag || input.stage || input.stageId || input.trigger || "");
  if (tag === "final" || tag === "arbiter" || tag === "upgrade") return "arbiter";
  if (tag === "review") return "review";
  if (tag === "followup") return "followup";
  if (tag === "draft" || tag === "panel") return "draft";
  const tier = String(input.tier || "");
  if (tier.includes("终裁")) return "arbiter";
  if (tier.includes("互审")) return "review";
  if (tier.includes("追问")) return "followup";
  return "draft";
}

export function stageLabelOf(id) {
  if (id === "followup") return "多轮追问";
  return STAGE_BY_ID[id]?.title || "独立取证";
}

export function shortStageLabel(id) {
  if (id === "followup") return "追问";
  return STAGE_BY_ID[id]?.short || "取证";
}

export function statusTone(status) {
  if (status === "running") return "live";
  if (status === "error" || status === "failed") return "error";
  if (status === "interrupted" || status === "aborted" || status === "degraded") return "warn";
  if (status === "completed" || status === "done" || status === "timeout" || status === "max-steps" || status === "max-tokens") {
    return "ok";
  }
  return "muted";
}

export function isConfiguredExpert(expert) {
  return Boolean(expert && isNonEmptyString(expert.provider) && isNonEmptyString(expert.model));
}

export function expertKey(expert) {
  if (!isConfiguredExpert(expert)) return "";
  return `${expert.provider.trim()}/${expert.model.trim()}`;
}

export function routeOf(expert, unsetText = "（未配置）") {
  return expertKey(expert) || unsetText;
}

export function sameRoute(a, b) {
  const ka = expertKey(a);
  return Boolean(ka) && ka === expertKey(b);
}

export function hasRoster(cfg) {
  return Boolean(cfg && Array.isArray(cfg.panelists) && cfg.panelists.some(isConfiguredExpert));
}

export function resolveEffectiveRoles(cfg = {}) {
  const panelists = Array.isArray(cfg.panelists) ? cfg.panelists.filter(isConfiguredExpert) : [];
  const firstPanelist = panelists[0];
  const explicitFinal = isConfiguredExpert(cfg.finalExpert) ? cfg.finalExpert : undefined;
  const explicitReviewer = isConfiguredExpert(cfg.reviewer) ? cfg.reviewer : undefined;
  const finalAuto = cfg.finalAuto === true || !explicitFinal;
  const reviewerAuto = cfg.reviewerAuto === true || !explicitReviewer;
  const finalExpert = finalAuto ? firstPanelist : explicitFinal || firstPanelist;
  const reviewer = reviewerAuto ? firstPanelist || finalExpert : explicitReviewer || firstPanelist || finalExpert;
  const workerModel = isConfiguredExpert(cfg.workerModel) ? cfg.workerModel : null;
  return { panelists, firstPanelist, finalAuto, reviewerAuto, finalExpert, reviewer, workerModel };
}

export function sanitizeExpert(raw, fallback) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const provider = isNonEmptyString(raw.provider) ? raw.provider.trim() : fallback?.provider;
  const model = isNonEmptyString(raw.model) ? raw.model.trim() : fallback?.model;
  if (!provider || !model) return fallback;
  const label = isNonEmptyString(raw.label)
    ? raw.label.trim()
    : fallback?.label || model.split("/").pop() || model;
  const out = { label, provider, model };
  if (isNonEmptyString(raw.reasoningEffort)) {
    out.reasoningEffort = raw.reasoningEffort.trim();
  }
  return out;
}

/**
 * 显式清空（null / 空对象 / 全部字段均为空字符串）与「字段未传 / 畸形补丁」必须区分：
 * 前者表示「跟随第一位 / 不指定」，后者表示「保持原值」。
 */
export function isClearingExpertPatch(raw) {
  if (raw === null) return true;
  if (typeof raw !== "object" || Array.isArray(raw)) return false;
  const keys = Object.keys(raw);
  if (keys.length === 0) return true;
  const allowed = new Set(["label", "provider", "model", "reasoningEffort"]);
  if (keys.some((key) => !allowed.has(key))) return false;
  for (const key of keys) {
    if (typeof raw[key] !== "string") return false;
  }
  return (
    !isNonEmptyString(raw.label) &&
    !isNonEmptyString(raw.provider) &&
    !isNonEmptyString(raw.model) &&
    !isNonEmptyString(raw.reasoningEffort)
  );
}

export function normalizeConfig(raw = {}) {
  const cfg = typeof raw === "object" && raw !== null ? raw : {};
  const configuredFinal = sanitizeExpert(cfg.finalExpert, undefined);
  const configuredReviewer = sanitizeExpert(cfg.reviewer, undefined);
  const configuredPanelists = Array.isArray(cfg.panelists)
    ? cfg.panelists
        .map((entry, index) => sanitizeExpert(entry, { label: `专家 ${index + 1}`, provider: "", model: "" }))
        .filter(isConfiguredExpert)
    : [];

  // 仅当未显式传入 panelists（兼容旧配置只配 finalExpert）时退回终裁专家；
  // 显式传入 panelists: [] 表示明确清空阵容，保持与宿主 applySettingsPatch 一致。
  const panelists =
    configuredPanelists.length > 0
      ? configuredPanelists
      : !Array.isArray(cfg.panelists) && configuredFinal
        ? [configuredFinal]
        : [];
  const finalAuto = cfg.finalAuto === true || !configuredFinal;
  const reviewerAuto = cfg.reviewerAuto === true || !configuredReviewer;
  const firstPanelist = panelists[0];
  const finalExpert = finalAuto
    ? firstPanelist ?? configuredFinal ?? unconfiguredExpert("终裁专家")
    : configuredFinal ?? firstPanelist ?? unconfiguredExpert("终裁专家");
  const reviewer = reviewerAuto
    ? firstPanelist ?? (isConfiguredExpert(finalExpert) ? finalExpert : unconfiguredExpert("互审官"))
    : configuredReviewer ?? firstPanelist ?? finalExpert;

  return {
    finalExpert,
    finalAuto,
    reviewerAuto,
    workerModel: sanitizeExpert(cfg.workerModel, undefined) ?? null,
    panelists,
    reviewer,
    // 并行取证数 = 已启用专家数（单一事实源）
    maxPanelists: Math.max(1, panelists.length),
    // 多轮评审是唯一流程：交叉互审恒开启
    crossReview: true,
    enableArbiter: cfg.enableArbiter !== false,
    defaultContextMode: "digest",
    requireApproval: cfg.requireApproval !== false,
    approvalTimeoutSeconds: BUDGET.APPROVAL_TIMEOUT_S,
    maxDigestEvents: BUDGET.MAX_DIGEST_EVENTS,
    maxStepsPerExpert: clampSteps(cfg.maxStepsPerExpert, BUDGET.DEFAULT_STEPS),
    expertTimeoutSeconds: clampTimeoutSeconds(cfg.expertTimeoutSeconds, BUDGET.DEFAULT_TIMEOUT_S),
  };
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
      .filter(isConfiguredExpert);
    if (cleaned.length > 0) config.panelists = cleaned;
    else if (patch.panelists.length === 0) config.panelists = [];
    config.maxPanelists = Math.max(1, Array.isArray(config.panelists) ? config.panelists.length : 1);
  }
  const firstPanelist = Array.isArray(config.panelists) ? config.panelists[0] : undefined;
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
    config.finalExpert = firstPanelist ?? unconfiguredExpert("终裁专家");
  }
  if (patch.workerModel !== undefined) {
    config.workerModel = isClearingExpertPatch(patch.workerModel)
      ? null
      : sanitizeExpert(patch.workerModel, config.workerModel) ?? null;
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
    const configuredFinal = isConfiguredExpert(config.finalExpert) ? config.finalExpert : undefined;
    config.reviewer = firstPanelist ?? configuredFinal ?? unconfiguredExpert("互审官");
  }
  if (typeof patch.requireApproval === "boolean") {
    config.requireApproval = patch.requireApproval;
  }
  if (Number.isInteger(patch.maxStepsPerExpert) && patch.maxStepsPerExpert >= BUDGET.MIN_STEPS && patch.maxStepsPerExpert <= BUDGET.MAX_STEPS) {
    config.maxStepsPerExpert = patch.maxStepsPerExpert;
  }
  if (Number.isInteger(patch.expertTimeoutSeconds) && patch.expertTimeoutSeconds >= BUDGET.MIN_TIMEOUT_S && patch.expertTimeoutSeconds <= BUDGET.MAX_TIMEOUT_S) {
    config.expertTimeoutSeconds = patch.expertTimeoutSeconds;
  }
  return config;
}

export function buildSavePayload(rawCfg) {
  const next = normalizeConfig(rawCfg);
  const emptySlot = { label: "", provider: "", model: "" };
  return {
    enableArbiter: next.enableArbiter !== false,
    requireApproval: next.requireApproval !== false,
    maxStepsPerExpert: next.maxStepsPerExpert,
    expertTimeoutSeconds: next.expertTimeoutSeconds,
    panelists: next.panelists,
    finalAuto: next.finalAuto === true,
    finalExpert: !next.finalAuto && isConfiguredExpert(next.finalExpert) ? next.finalExpert : emptySlot,
    reviewerAuto: next.reviewerAuto === true,
    reviewer: !next.reviewerAuto && isConfiguredExpert(next.reviewer) ? next.reviewer : emptySlot,
    workerModel: isConfiguredExpert(next.workerModel) ? next.workerModel : null,
  };
}

export function extractFailoverEvents(record) {
  if (!record || typeof record !== "object") return [];
  if (Array.isArray(record.failoverHistory) && record.failoverHistory.length > 0) {
    return record.failoverHistory.filter(Boolean);
  }
  return record.failover ? [record.failover] : [];
}

export function failoverEventKey(event) {
  if (!event || !event.from || !event.to) return "";
  return `${event.from}->${event.to}@${event.at || ""}`;
}

export function dedupeFailoverEvents(records) {
  const seen = new Set();
  const out = [];
  for (const record of Array.isArray(records) ? records : []) {
    for (const event of extractFailoverEvents(record)) {
      const key = failoverEventKey(event);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(event);
    }
  }
  return out;
}

export function countFailovers(records) {
  return dedupeFailoverEvents(records).length;
}

/**
 * 唯一权威的阶段状态机（前后端共用）：
 * 追踪多跳路由灾备链，只有链条终点拿到有效结论才算「已恢复」；
 * 单专家未恢复失败判 failed，多专家部分成功判 degraded，手动收尾判 interrupted。
 */
export function computeStageState(items, optional = false) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return optional ? "skipped" : "pending";
  const statusOf = (item) => item?.status || item?.activity || "completed";
  if (list.some((item) => statusOf(item) === "running")) return "running";

  const concluded = (item) => {
    if (item?.emptyConclusion === true) return false;
    return CONCLUDED_STATUSES.has(statusOf(item));
  };
  const routeKey = (item) => item?.expertRoute || item?.route || "";

  const edges = new Map();
  for (const item of list) {
    for (const event of extractFailoverEvents(item)) {
      if (!event?.from || !event?.to) continue;
      let nexts = edges.get(event.from);
      if (!nexts) {
        nexts = new Set();
        edges.set(event.from, nexts);
      }
      nexts.add(event.to);
    }
  }
  const concludedRoutes = new Set(list.filter(concluded).map(routeKey).filter(Boolean));
  const recovered = (item) => {
    if (concluded(item)) return false;
    const sources = extractFailoverEvents(item).filter((event) => event?.role === "source" && event.from && event.to);
    if (sources.length === 0) return false;
    const start = sources[sources.length - 1].to;
    const visited = new Set([routeKey(item)]);
    const queue = [start];
    while (queue.length > 0) {
      const route = queue.shift();
      if (!route || visited.has(route)) continue;
      visited.add(route);
      if (concludedRoutes.has(route)) return true;
      const nexts = edges.get(route);
      if (nexts) {
        for (const next of nexts) queue.push(next);
      }
    }
    return false;
  };

  const active = list.filter((item) => !recovered(item));
  if (active.length === 0) return "done";
  const doneCount = active.filter(concluded).length;
  if (doneCount === active.length) return "done";
  if (doneCount > 0) return "degraded";
  if (active.every((item) => statusOf(item) === "error")) return "failed";
  if (active.some((item) => statusOf(item) === "interrupted")) return "interrupted";
  return "degraded";
}

export function rosterSetupHint(config, commandName = "expert") {
  if (hasRoster(config)) return null;
  return (
    `DSH 专家团还没有配置阵容：请打开「设置 → DSH 专家团 → 设置」，用宿主模型选择器至少选一位取证专家` +
    `（目录与「新会话窗口」选模型同源）；只想先看有哪些路由也可以执行 \`/${commandName} routes\`。仓库不预置任何默认模型。`
  );
}

export function rosterLines(config) {
  const panelists = Array.isArray(config?.panelists) ? config.panelists.filter(isConfiguredExpert) : [];
  const lines =
    panelists.length > 0
      ? panelists.map(
          (expert, index) =>
            `${index + 1}. ${expert.label} — \`${routeOf(expert)}\`` +
            (expert.reasoningEffort ? ` (effort: ${expert.reasoningEffort})` : ""),
        )
      : ["（未配置取证专家）"];
  const finalExpert = config?.finalExpert ?? unconfiguredExpert("终裁专家");
  lines.push(
    `★ 终裁：${finalExpert.label} — \`${routeOf(finalExpert)}\`` +
      (finalExpert.reasoningEffort ? ` (effort: ${finalExpert.reasoningEffort})` : ""),
  );
  return lines;
}

export function isValidChildId(childId) {
  return (
    typeof childId === "string" &&
    childId.length > 0 &&
    childId.length <= 128 &&
    childId !== "." &&
    /^[A-Za-z0-9._-]+$/.test(childId) &&
    !childId.includes("..")
  );
}
