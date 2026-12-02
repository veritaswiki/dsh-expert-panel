/**
 * Host-side view of DSH's model catalog.
 *
 * The browser model picker reads `ctx.modelDirectories` (provided by
 * `@deepseek-ai/dsh-client-ui-model-selection`), whose catalog is the RPC
 * projection of `ctx.llm.listProviders()` + `listModels()` +
 * `resolveModelInfo()`. This module mirrors that projection on the Host so the
 * panel can validate every saved or executed expert route against the exact
 * same source of truth instead of trusting hand-written provider/model strings.
 */
import { isNonEmptyString } from "./contracts.js";

function reasoningOf(resolved, model) {
  const source = resolved?.reasoning ?? model?.reasoning;
  if (!source || typeof source !== "object") return undefined;
  const efforts = Array.isArray(source.efforts)
    ? source.efforts
        .map((effort) =>
          typeof effort === "string"
            ? { id: effort, name: effort }
            : effort && isNonEmptyString(effort.id)
              ? {
                  id: effort.id,
                  name: isNonEmptyString(effort.name) ? effort.name : effort.id,
                  ...(isNonEmptyString(effort.description) ? { description: effort.description } : {}),
                }
              : null,
        )
        .filter(Boolean)
    : [];
  if (efforts.length === 0 && !isNonEmptyString(source.defaultEffort)) return undefined;
  return {
    efforts,
    ...(isNonEmptyString(source.defaultEffort) ? { defaultEffort: source.defaultEffort } : {}),
  };
}

/**
 * Read the live Host model catalog in the same shape the DSH model picker
 * consumes: provider groups with model ids, display names, and reasoning
 * metadata. Provider-local failures are isolated exactly like DSH's
 * `buildModelCatalog`, so an unavailable provider cannot silently widen the
 * set of accepted routes.
 *
 * @param {object} ctx - Host context carrying the `llm` registry.
 * @returns {Promise<{ok: boolean, groups: Array, failures: Array, reason: string}>}
 */
export async function readHostModelCatalog(ctx) {
  let llm;
  try {
    llm = ctx?.get?.("llm");
  } catch {
    llm = undefined;
  }
  if (!llm || typeof llm.listProviders !== "function" || typeof llm.listModels !== "function") {
    return {
      ok: false,
      groups: [],
      failures: [],
      reason: "宿主没有提供 llm 模型注册表，无法读取 DSH 模型选择目录",
    };
  }

  const groups = [];
  const failures = [];
  let providers;
  try {
    providers = await llm.listProviders();
  } catch (error) {
    return {
      ok: false,
      groups: [],
      failures: [],
      reason: `读取 DSH provider 列表失败：${error instanceof Error ? error.message : String(error)}`,
    };
  }

  for (const provider of Array.isArray(providers) ? providers : []) {
    if (!provider || !isNonEmptyString(provider.id)) continue;
    let models;
    try {
      models = await llm.listModels(provider.id);
    } catch (error) {
      failures.push({
        id: provider.id,
        name: provider.name || provider.id,
        message: error instanceof Error ? error.message : String(error),
      });
      continue;
    }

    const entries = [];
    let providerFailed = false;
    for (const model of Array.isArray(models) ? models : []) {
      if (!model || !isNonEmptyString(model.id)) continue;
      let resolved;
      try {
        resolved =
          typeof llm.resolveModelInfo === "function"
            ? await llm.resolveModelInfo(provider.id, model.id)
            : undefined;
      } catch (error) {
        // DSH marks the whole provider group failed when one model cannot be
        // resolved; mirror that so validation cannot accept a route the picker
        // would not show.
        failures.push({
          id: provider.id,
          name: provider.name || provider.id,
          message: error instanceof Error ? error.message : String(error),
        });
        providerFailed = true;
        break;
      }
      const reasoning = reasoningOf(resolved, model);
      entries.push({
        id: model.id,
        name: isNonEmptyString(model.name) ? model.name : model.id,
        ...(reasoning ? { reasoning } : {}),
      });
    }
    if (!providerFailed && entries.length > 0) {
      groups.push({
        id: provider.id,
        name: isNonEmptyString(provider.name) ? provider.name : provider.id,
        models: entries,
      });
    }
  }

  return { ok: true, groups, failures, reason: "" };
}

/** Flatten provider groups into exact provider/model routes. */
export function catalogRoutes(groups) {
  const routes = new Map();
  for (const group of Array.isArray(groups) ? groups : []) {
    if (!group || !isNonEmptyString(group.id)) continue;
    for (const model of Array.isArray(group.models) ? group.models : []) {
      if (!model || !isNonEmptyString(model.id)) continue;
      routes.set(`${group.id}/${model.id}`, {
        provider: group.id,
        providerName: group.name || group.id,
        model: model.id,
        label: model.name || model.id,
        reasoning: model.reasoning,
      });
    }
  }
  return routes;
}

/** Every configured expert slot, including auto-resolved reviewer/final. */
export function configuredRoutes(config) {
  const out = [];
  const push = (slot, expert) => {
    if (!expert || !isNonEmptyString(expert.provider) || !isNonEmptyString(expert.model)) return;
    out.push({
      slot,
      label: isNonEmptyString(expert.label) ? expert.label : expert.model,
      provider: expert.provider,
      model: expert.model,
      ...(isNonEmptyString(expert.reasoningEffort) ? { reasoningEffort: expert.reasoningEffort } : {}),
    });
  };
  const panelists = Array.isArray(config?.panelists) ? config.panelists : [];
  panelists.forEach((expert, index) => push(`① 取证专家 #${index + 1}`, expert));
  // Validate the arbiter slot even while the stage is off: the setting remains
  // selectable and must be valid before it can be re-enabled.
  push("③ 终裁专家", config?.finalExpert);
  if (config?.reviewerAuto !== true) push("② 互审官", config?.reviewer);
  push("日常主力", config?.workerModel);
  return out;
}

/**
 * Validate configured routes against the live DSH catalog.
 *
 * @param {object} config - normalized panel config.
 * @param {Array} groups - catalog groups from {@link readHostModelCatalog}.
 * @returns {{ok: boolean, errors: string[]}}
 */
export function validateConfigAgainstCatalog(config, groups) {
  const routes = catalogRoutes(groups);
  const errors = [];
  const seen = new Set();
  for (const entry of configuredRoutes(config)) {
    const key = `${entry.slot}:${entry.provider}/${entry.model}:${entry.reasoningEffort || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const found = routes.get(`${entry.provider}/${entry.model}`);
    if (!found) {
      errors.push(
        `${entry.slot}「${entry.label}」的模型 ${entry.provider}/${entry.model} 不在 DSH 模型选择目录中；请在设置页从宿主模型目录重新选择。`,
      );
      continue;
    }
    if (entry.reasoningEffort) {
      const efforts = Array.isArray(found.reasoning?.efforts) ? found.reasoning.efforts : [];
      if (!efforts.some((effort) => (typeof effort === "string" ? effort : effort?.id) === entry.reasoningEffort)) {
        errors.push(
          `${entry.slot}「${entry.label}」的推理档位 ${entry.reasoningEffort} 不在 ${entry.provider}/${entry.model} 的 DSH 模型目录中；请重新选择。`,
        );
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Throw unless every configured route is currently selectable in DSH.
 * Used before a run so a hand-edited settings file cannot bypass the UI.
 *
 * @param {object} ctx - Host context carrying `llm`.
 * @param {object} config - normalized panel config.
 */
export async function assertConfigRoutesAvailable(ctx, config) {
  const catalog = await readHostModelCatalog(ctx);
  if (!catalog.ok) {
    throw new Error(`${catalog.reason}。请先在 DSH 中配置 provider 与模型凭据，再到「DSH 专家团 → 设置」选择阵容。`);
  }
  const verdict = validateConfigAgainstCatalog(config, catalog.groups);
  if (!verdict.ok) throw new Error(verdict.errors.join("\n"));
}
