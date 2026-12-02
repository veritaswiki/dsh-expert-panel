import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import z from "@deepseek-ai/schemastery";
import { BUDGET, applySettingsPatch } from "./contracts.js";

function readPluginVersion() {
  try {
    const raw = fs.readFileSync(new URL("../package.json", import.meta.url), "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed?.version === "string" && parsed.version.trim() ? parsed.version.trim() : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

export const PLUGIN_VERSION = readPluginVersion();


/**
 * Declaring `Config` is what gives this bundle a real settings page: DSH
 * projects this schema into a settings form and validates the row's `config`
 * at activation. Every tunable lives here so the whole plugin is configurable
 * from the UI without hand-editing YAML.
 *
 * Each call builds a fresh object schema: schemastery schemas are mutable, so
 * sharing one instance between `.required()`, an array item, and an optional
 * field would leak the required-ness across all three.
 */
const expertEntry = () =>
  z.object({
    label: z.string().description("显示名称（面板与审批卡片里用这个名字）"),
    provider: z.string().required().description("provider id（必须来自 DSH 模型选择目录；请在设置页选择，不要手填）"),
    model: z.string().required().description("模型 id（必须来自 DSH 模型选择目录；请在设置页选择，不要手填）"),
    reasoningEffort: z.string().description("推理档位（必须是该模型在 DSH 目录中声明的档位；留空用默认档）"),
  });

/**
 * An all-optional entry for fields a user may legitimately leave out.
 * schemastery descends into an absent object and still demands its required
 * inner keys, so an optional field must not reuse the strict shape above —
 * otherwise omitting it rejects the whole config and the plugin fails to load.
 */
const optionalExpertEntry = () =>
  z.object({
    label: z.string().description("显示名称；留空则取专家库第一位"),
    provider: z.string().description("provider id（必须来自 DSH 模型选择目录）；留空表示该位专家未配置"),
    model: z.string().description("模型 id（必须来自 DSH 模型选择目录）；留空表示该位专家未配置"),
    reasoningEffort: z.string().description("推理档位（必须是该模型在 DSH 目录中声明的档位）；留空用默认档"),
  });

export const Config = z.object({
  finalExpert: optionalExpertEntry().description(
    "终裁专家：最贵，只在专家团收敛不了时出场；留空则自动由第一位取证专家承担",
  ),
  panelists: z.array(expertEntry()).default([]).description("① 独立取证专家：≥1 位并行只读诊断，各自产出独立报告"),
  reviewer: optionalExpertEntry().description("② 互审官：逐条挑刺、裁决分歧、收敛方案；留空则取第一位取证专家"),
  enableArbiter: z.boolean().default(true).description("③ 是否启用终裁定稿（关闭则只跑前两轮）"),
  workerModel: optionalExpertEntry().description("指派单回交目标（日常主力模型）；留空则不指定"),

  requireApproval: z.boolean().default(true).description("主力模型主动申请时是否弹审批卡片"),
  maxStepsPerExpert: z
    .number()
    .step(1)
    .min(BUDGET.MIN_STEPS)
    .max(BUDGET.MAX_STEPS)
    .default(BUDGET.DEFAULT_STEPS)
    .description("单次专家运行最大步数预算；到限后强制收尾交回主模型，防卡死"),
  expertTimeoutSeconds: z
    .number()
    .step(1)
    .min(BUDGET.MIN_TIMEOUT_S)
    .max(BUDGET.MAX_TIMEOUT_S)
    .default(BUDGET.DEFAULT_TIMEOUT_S)
    .description("单次专家运行有效工作时长上限（秒，不含工具执行等待）；超时自动收尾并提取阶段性结论"),
});

export function dshRootDir() {
  if (process.env.DSH_HOME) return process.env.DSH_HOME;
  return path.join(os.homedir(), ".dsh");
}

export function settingsFilePath() {
  return path.join(dshRootDir(), "state", "expert-panel-settings.json");
}

/**
 * File-stat-cached JSON snapshot of persisted settings per file path.
 * Prevents hot-path systemPrompt renders from repeatedly reading and parsing disk JSON.
 */
const settingsReadCache = new Map();

function cloneSettingsSnapshot(data) {
  return data && typeof data === "object" ? JSON.parse(JSON.stringify(data)) : data;
}

function buildConfigScratch(config) {
  return {
    enableArbiter: config.enableArbiter,
    finalAuto: config.finalAuto,
    finalExpert: config.finalExpert && typeof config.finalExpert === "object" ? { ...config.finalExpert } : undefined,
    workerModel:
      config.workerModel && typeof config.workerModel === "object"
        ? { ...config.workerModel }
        : (config.workerModel ?? null),
    panelists: Array.isArray(config.panelists)
      ? config.panelists.map((item) => (item && typeof item === "object" ? { ...item } : item))
      : [],
    reviewerAuto: config.reviewerAuto,
    reviewer: config.reviewer && typeof config.reviewer === "object" ? { ...config.reviewer } : undefined,
    requireApproval: config.requireApproval,
    maxStepsPerExpert: config.maxStepsPerExpert,
    expertTimeoutSeconds: config.expertTimeoutSeconds,
    maxPanelists: config.maxPanelists,
  };
}

export function loadPersistedSettings(config) {
  const file = settingsFilePath();
  let st;
  try {
    st = fs.statSync(file);
  } catch {
    settingsReadCache.delete(file);
    return config;
  }
  const cached = settingsReadCache.get(file);
  if (
    cached &&
    cached.mtimeMs === st.mtimeMs &&
    cached.ctimeMs === st.ctimeMs &&
    cached.size === st.size &&
    cached.ino === st.ino
  ) {
    return applySettingsPatch(config, cloneSettingsSnapshot(cached.data));
  }
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    settingsReadCache.set(file, {
      mtimeMs: st.mtimeMs,
      ctimeMs: st.ctimeMs,
      size: st.size,
      ino: st.ino,
      data: cloneSettingsSnapshot(saved),
    });
    applySettingsPatch(config, saved);
  } catch {
    // ignore malformed state file
  }
  return config;
}

/** Preview the effective config a patch would produce without writing it. */
export function previewPersistedSettings(config, patch) {
  return applySettingsPatch(buildConfigScratch(config), patch);
}

export function savePersistedSettings(config, patch) {
  // Compute normalized next state on a scratch copy first so a disk write failure
  // can never leave live in-memory `config` diverged from the persisted file.
  const next = previewPersistedSettings(config, patch);
  const file = settingsFilePath();
  const dir = path.dirname(file);
  const payload = {
    enableArbiter: next.enableArbiter !== false,
    finalAuto: next.finalAuto === true,
    finalExpert: next.finalAuto ? null : next.finalExpert ?? null,
    workerModel: next.workerModel ?? null,
    panelists: next.panelists,
    reviewerAuto: next.reviewerAuto === true,
    reviewer: next.reviewerAuto ? null : next.reviewer ?? null,
    requireApproval: next.requireApproval,
    maxStepsPerExpert: next.maxStepsPerExpert,
    expertTimeoutSeconds: next.expertTimeoutSeconds,
    updatedAt: Date.now(),
  };
  const serialized = JSON.stringify(payload, null, 2);
  fs.mkdirSync(dir, { recursive: true });
  const tmpFile = `${file}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`;
  try {
    fs.writeFileSync(tmpFile, serialized, "utf8");
    fs.renameSync(tmpFile, file);
  } catch (error) {
    try {
      fs.rmSync(tmpFile, { force: true });
    } catch {
      // ignore temp cleanup failure
    }
    throw error;
  }

  applySettingsPatch(config, patch);
  try {
    const st = fs.statSync(file);
    settingsReadCache.set(file, {
      mtimeMs: st.mtimeMs,
      ctimeMs: st.ctimeMs,
      size: st.size,
      ino: st.ino,
      data: JSON.parse(serialized),
    });
  } catch {
    settingsReadCache.delete(file);
  }
  return config;
}
