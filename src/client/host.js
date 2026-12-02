import { React } from './react-shim.js';
import { translate } from './i18n.js';
import {
  BUDGET,
  LABEL_PREFIX,
  computeStageState,
  countFailovers,
  extractFailoverEvents,
  normalizeConfig,
  parseRunLabel,
  stageIdOf,
  stageLabelOf,
} from '../../lib/contracts.js';

export const STORAGE_SLOT = 'expert-panel-ui-state-v3';

/**
 * 宿主 `modelDirectories` 服务（由 @deepseek-ai/dsh-client-ui-model-selection 提供）。
 * 设置页与「新会话窗口」读同一份目录；插件不维护自己的模型清单。
 */
let hostModelService = null;
let hostModelResolved = false;
const hostModelListeners = new Set();

export function setHostModelService(service) {
  hostModelService = service || null;
  hostModelResolved = true;
  for (const listener of [...hostModelListeners]) {
    try {
      listener();
    } catch {
      /* 单个订阅者异常不影响其他订阅者 */
    }
  }
}

export function useHostModelCatalog() {
  const [state, setState] = React.useState({ status: 'loading', groups: [], failures: [], error: '' });
  const [service, setService] = React.useState(() => hostModelService);

  // Stay subscribed for the lifetime of the hook so late injection or host
  // service hot-swap always updates the catalog cleanly without flashing 'unavailable'.
  React.useEffect(() => {
    setService(hostModelService);
    return subscribeHostModel(() => setService(hostModelService));
  }, []);

  React.useEffect(() => {
    const catalog = service && service.catalog;
    if (!catalog || typeof catalog.load !== 'function' || !catalog.store || typeof catalog.store.getSnapshot !== 'function') {
      if (hostModelResolved || service !== null) {
        setState({ status: 'unavailable', groups: [], failures: [], error: '' });
        return undefined;
      }
      // Give host inject() a brief grace window before marking catalog unavailable.
      setState((prev) => (prev.status === 'loading' ? prev : { status: 'loading', groups: [], failures: [], error: '' }));
      const graceTimer = setTimeout(() => {
        if (!hostModelService) {
          setState({ status: 'unavailable', groups: [], failures: [], error: '' });
        }
      }, 600);
      return () => clearTimeout(graceTimer);
    }

    let alive = true;
    const read = () => {
      if (!alive) return;
      let snapshot = null;
      try {
        snapshot = catalog.store.getSnapshot();
      } catch {
        snapshot = null;
      }
      const value = snapshot && snapshot.value ? snapshot.value : null;
      setState({
        status: value === null ? (snapshot && snapshot.status === 'error' ? 'error' : 'loading') : 'ready',
        groups: value && Array.isArray(value.groups) ? value.groups : [],
        failures: value && Array.isArray(value.failures) ? value.failures : [],
        error: snapshot && snapshot.error ? String(snapshot.error) : '',
      });
    };

    read();
    let off = null;
    try {
      off = catalog.store.subscribe(read);
    } catch {
      off = null;
    }
    try {
      Promise.resolve(catalog.load()).then(read).catch(read);
    } catch {
      /* 保持当前快照，UI 会显示降级提示 */
    }

    return () => {
      alive = false;
      try {
        if (typeof off === 'function') off();
      } catch {
        /* ignore */
      }
    };
  }, [service]);

  const reload = React.useCallback(() => {
    try {
      const catalog = service && service.catalog;
      if (!catalog) return;
      if (typeof catalog.refresh === 'function') catalog.refresh();
      else if (typeof catalog.load === 'function') catalog.load();
    } catch {
      /* 目录不可用时保持当前列表 */
    }
  }, [service]);

  return { ...state, reload };
}

function subscribeHostModel(listener) {
  hostModelListeners.add(listener);
  return () => {
    hostModelListeners.delete(listener);
  };
}

export function flattenHostModels(groups) {
  const out = [];
  for (const group of Array.isArray(groups) ? groups : []) {
    const provider = group && group.id ? String(group.id) : '';
    if (!provider) continue;
    for (const model of Array.isArray(group.models) ? group.models : []) {
      if (!model || !model.id) continue;
      out.push({
        provider,
        model: String(model.id),
        label: model.name ? String(model.name) : String(model.id),
        reasoning: model.reasoning && typeof model.reasoning === 'object' ? model.reasoning : undefined,
      });
    }
  }
  return out;
}

export function hostModelGroups(groups) {
  const out = [];
  for (const group of Array.isArray(groups) ? groups : []) {
    const provider = group && group.id ? String(group.id) : '';
    if (!provider) continue;
    const models = (Array.isArray(group.models) ? group.models : [])
      .filter((model) => model && model.id)
      .map((model) => ({ provider, model: String(model.id), label: model.name ? String(model.name) : String(model.id) }));
    if (models.length > 0) out.push({ id: provider, label: group.name ? String(group.name) : provider, models });
  }
  return out;
}

export function readLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_SLOT);
    return raw ? normalizeConfig(JSON.parse(raw)) : normalizeConfig({});
  } catch {
    return normalizeConfig({});
  }
}

export function writeLocalSettings(cfg) {
  try {
    localStorage.setItem(STORAGE_SLOT, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
}

export async function callHostApi(path, method = 'GET', body, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`/expert-panel/api/${path}`, {
      method,
      headers: { 'x-expert-panel-request': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });
    const text = await res.text().catch(() => '');
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || `HTTP ${res.status}` };
    }
    if (!res.ok) {
      const error = new Error(data?.error || `HTTP ${res.status}`);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error(translate('请求超时，请稍后重试'));
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function stageFromRuns(id, list, optional = false) {
  const runs = Array.isArray(list) ? list : [];
  return {
    id,
    label: stageLabelOf(id),
    state: computeStageState(runs, optional),
    experts: runs.map((run) => ({
      childId: run.childId,
      label: run.expert || run.label || '专家',
      route: run.route || '',
      activity: run.activity || 'completed',
      steps: Number(run.steps) || 0,
      maxSteps: Number(run.maxSteps) || BUDGET.DEFAULT_STEPS,
      activeWorkMs: Number(run.budget?.activeWorkMs) || 0,
      timeLocked: run.budget?.timeLocked === true || run.timeLocked === true,
      stepLocked: run.budget?.stepLocked === true,
      failover: run.failover || null,
      failoverHistory: extractFailoverEvents(run),
      emptyConclusion: run.emptyConclusion === true,
      stageLabel: run.tier || stageLabelOf(id),
    })),
  };
}

export function makeGroupFromRuns(runId, runs) {
  const list = Array.isArray(runs) ? [...runs] : [];
  const byStage = new Map();
  for (const run of list) {
    const stage = stageIdOf(run);
    if (!byStage.has(stage)) byStage.set(stage, []);
    byStage.get(stage).push(run);
  }
  const tiers = new Set(list.map((run) => run.tier));
  const followup = tiers.has('追问') || byStage.has('followup');
  const stageIds = followup
    ? ['followup']
    : list.length > 1 || tiers.has('互审') || tiers.has('终裁')
      ? ['draft', 'review', 'arbiter']
      : [stageIdOf(list[0] || {})];
  const stages = stageIds.map((id) => {
    const optional = id === 'arbiter' && !byStage.has('arbiter') && list.length > 1 && !tiers.has('终裁');
    return stageFromRuns(id, byStage.get(id) || [], optional);
  });
  const anyRunning = list.some((run) => run.activity === 'running');
  const anyError = list.length > 0 && list.every((run) => run.activity === 'error');
  const anyInterrupted = list.length > 0 && list.every((run) => run.activity === 'interrupted' || run.activity === 'aborted');
  const startedAt = list.reduce(
    (min, run) => Math.min(min, Number(run.startedAt) || Number(run.createdAt) || Date.now()),
    Number.POSITIVE_INFINITY,
  );
  const finishedAt = list.reduce((max, run) => Math.max(max, (Number(run.createdAt) || 0) + (Number(run.durationMs) || 0)), 0);
  return {
    runId,
    sessionId: list[0]?.sessionId || '',
    sessionTitle: list[0]?.sessionTitle || '',
    summary: list[0]?.summary || '',
    tier: followup ? 'followup' : tiers.has('终裁') ? 'review' : 'review_no_arbiter',
    status: anyRunning ? 'running' : anyError ? 'error' : anyInterrupted ? 'interrupted' : 'completed',
    startedAt: Number.isFinite(startedAt) ? startedAt : Date.now(),
    finishedAt: finishedAt || null,
    stages,
    runs: list,
    single: list.length === 1,
    failoverCount: countFailovers(list),
    timeLocked: list.some((run) => run.budget?.timeLocked || run.timeLocked),
    stepLocked: list.some((run) => run.budget?.stepLocked),
    emptyConclusion: list.some((run) => run.emptyConclusion),
  };
}

export function finalizeGroup(group) {
  const runs = Array.isArray(group.runs)
    ? [...group.runs].sort((a, b) => {
        const order = { draft: 0, review: 1, arbiter: 2, followup: 3 };
        const delta = (order[stageIdOf(a)] ?? 9) - (order[stageIdOf(b)] ?? 9);
        return delta !== 0 ? delta : (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
      })
    : [];
  const stageExperts = (Array.isArray(group.stages) ? group.stages : []).flatMap((stage) =>
    (Array.isArray(stage.experts) ? stage.experts : []).map((expert) => ({ ...expert, stageId: stage.id, stageLabel: stage.label })),
  );
  const experts =
    stageExperts.length > 0
      ? stageExperts
      : runs.map((run) => ({
          childId: run.childId,
          label: run.expert || '专家',
          route: run.route || '',
          activity: run.activity || 'completed',
          steps: Number(run.steps) || 0,
          maxSteps: Number(run.maxSteps) || BUDGET.DEFAULT_STEPS,
          activeWorkMs: Number(run.budget?.activeWorkMs) || 0,
          timeLocked: run.budget?.timeLocked === true,
          stepLocked: run.budget?.stepLocked === true,
          failover: run.failover || null,
          failoverHistory: extractFailoverEvents(run),
          emptyConclusion: run.emptyConclusion === true,
          stageId: stageIdOf(run),
          stageLabel: stageLabelOf(stageIdOf(run)),
        }));
  const finalRun =
    runs.find((run) => stageIdOf(run) === 'arbiter' && run.responsePreview) ||
    runs.find((run) => stageIdOf(run) === 'review' && run.responsePreview) ||
    [...runs].reverse().find((run) => run.responsePreview);
  const stageList = Array.isArray(group.stages) ? group.stages : [];
  const finalStageExpert =
    stageList.find((stage) => stage.id === 'arbiter' && stage.experts?.length > 0)?.experts?.[0] ||
    stageList.find((stage) => stage.id === 'review' && stage.experts?.length > 0)?.experts?.[0] ||
    stageList.find((stage) => stage.id === 'followup' && stage.experts?.length > 0)?.experts?.[0];
  const anyRunning = runs.some((run) => run.activity === 'running') || group.status === 'running';
  const startedAt = Number(group.startedAt) || Number(runs[0]?.startedAt) || Number(runs[0]?.createdAt) || Date.now();
  const finishedAt =
    Number(group.finishedAt) ||
    (runs.length > 0 ? Math.max(...runs.map((run) => (Number(run.createdAt) || 0) + (Number(run.durationMs) || 0))) : 0);
  const durationMs =
    finishedAt > startedAt ? finishedAt - startedAt : Math.max(0, ...runs.map((run) => Number(run.durationMs) || 0));
  const unique = new Set();
  let steps = 0;
  let tokens = 0;
  for (const run of runs) {
    if (unique.has(run.childId)) continue;
    unique.add(run.childId);
    steps += Number(run.steps) || 0;
    tokens += Number(run.totalTokens) || 0;
  }
  const expertSteps = experts.reduce((sum, expert) => sum + (Number(expert.steps) || 0), 0);
  if (steps < expertSteps) steps = expertSteps;
  if (tokens < (Number(group.tokens) || 0)) tokens = Number(group.tokens) || 0;
  const failoverCount = Number(group.failoverCount) || countFailovers([...runs, ...experts]);
  const activeStage = stageList.find((stage) => stage.state === 'running');
  return {
    ...group,
    runs,
    experts,
    finalRun,
    finalText: group.tier === 'followup' && group.finalText ? group.finalText : finalRun?.responsePreview || group.finalText || '',
    finalChildId: finalRun?.childId || finalStageExpert?.childId || experts[0]?.childId || '',
    promptText:
      group.tier === 'followup' && group.promptText
        ? group.promptText
        : runs.find((run) => run.promptPreview)?.promptPreview || group.promptText || '',
    steps,
    tokens,
    durationMs,
    failoverCount,
    isLive: anyRunning,
    status: anyRunning
      ? 'running'
      : group.status === 'error'
        ? 'error'
        : group.status === 'interrupted'
          ? 'interrupted'
          : group.status === 'degraded'
            ? 'degraded'
            : 'completed',
    sessionTitle: group.sessionTitle || runs[0]?.sessionTitle || '',
    summary: group.summary || runs[0]?.summary || runs[0]?.sessionTitle || '',
    activeStage: activeStage ? activeStage.id : null,
    emptyConclusion: Boolean(group.emptyConclusion) || runs.some((run) => run.emptyConclusion),
  };
}

export function groupRuns(runs, runGroups) {
  const list = Array.isArray(runs) ? runs : [];
  const hostGroups = Array.isArray(runGroups) ? runGroups : [];
  const byRunId = new Map();
  for (const group of hostGroups) {
    if (!group || !group.runId) continue;
    byRunId.set(group.runId, { ...group, runs: [] });
  }
  const ungrouped = [];
  for (const run of list) {
    const group = run.runId ? byRunId.get(run.runId) : undefined;
    if (group) group.runs.push(run);
    else ungrouped.push(run);
  }
  // 追问组复用了原 childId 但独立记录了 finalText/promptText/currentTool：补齐 currentTool/steps/tokens 供实时展示
  for (const group of byRunId.values()) {
    if (group.tier === 'followup' && group.runs.length === 0 && group.currentTool && Array.isArray(group.childIds) && group.childIds[0]) {
      const fuExpert = group.stages?.[0]?.experts?.[0];
      group.runs.push({
        childId: group.childIds[0],
        activity: group.status === 'running' ? 'running' : group.status === 'interrupted' ? 'interrupted' : 'completed',
        currentTool: group.currentTool,
        steps: Number(fuExpert?.steps) || 0,
        totalTokens: Number(group.tokens) || 0,
        stage: 'followup',
      });
    }
  }
  const extra = new Map();
  for (const run of ungrouped) {
    const key = run.runId || `single:${run.childId}`;
    if (!extra.has(key)) extra.set(key, []);
    extra.get(key).push(run);
  }
  for (const [key, runList] of extra) {
    if (byRunId.has(key)) continue;
    byRunId.set(key, makeGroupFromRuns(key, runList));
  }
  return [...byRunId.values()]
    .map(finalizeGroup)
    .filter((group) => group.experts.length > 0 || group.runs.length > 0 || group.status === 'error' || Boolean(group.finalText))
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
}

export function extractChildMetrics(childSummary, parentTeam, childId) {
  const pv = childSummary?.projectionValues ?? childSummary?.projections ?? {};
  const stats = pv.sessionStats ?? {};
  const usage = pv.tokenUsage?.totals ?? {};
  const timing = pv.subagentTiming ?? {};
  const modelSel = pv.modelSelection?.lastUsed ?? {};
  const outline = Array.isArray(pv.turnOutline?.turns) ? pv.turnOutline.turns : [];
  const lastTurn = outline.length > 0 ? outline[outline.length - 1] : null;
  const steps = Number(stats.steps) || 0;
  const turns = Number(stats.turns) || outline.length || 0;
  const totalTokens =
    (Number(usage.uncachedInputTokens) || 0) +
    (Number(usage.outputTokens) || 0) +
    (Number(usage.cacheReadTokens) || 0) +
    (Number(usage.cacheWriteTokens) || 0);
  const outputTokens = Number(usage.outputTokens) || 0;
  const activeMs =
    timing.active && Number.isFinite(timing.active.through) && Number.isFinite(timing.active.since)
      ? Math.max(0, timing.active.through - timing.active.since)
      : 0;
  const durationMs =
    (Number(timing.settledMs) || 0) + activeMs || (Number(stats.llmMs) || 0) + (Number(stats.toolMs) || 0);
  const completed = timing.lastTurnCompleted === true || (!childSummary?.running && steps > 0);
  const route = modelSel.provider && modelSel.model ? `${modelSel.provider}/${modelSel.model}` : modelSel.model || '';
  const members = Array.isArray(parentTeam?.members) ? parentTeam.members : [];
  const tasks = Array.isArray(parentTeam?.tasks) ? parentTeam.tasks : [];
  const member = members.find((entry) => entry && entry.id === childId);
  const memberTasks = tasks.filter((task) => task && (task.ownerId === childId || (member && task.ownerName === member.name)));
  return {
    steps,
    turns,
    totalTokens,
    outputTokens,
    durationMs,
    completed,
    route,
    promptPreview: typeof lastTurn?.prompt === 'string' ? lastTurn.prompt : '',
    responsePreview: typeof lastTurn?.response === 'string' ? lastTurn.response : '',
    teamMemberName: member?.name || '',
    teamTasks: memberTasks,
  };
}

/**
 * Single authoritative client panel store merging host HTTP snapshots with live
 * DSH session projections. Also computes `hasLive` across both flat runs and
 * `runGroups` (so live follow-ups keep 2s polling) and prunes removed sessions.
 */
export function createPanelStore(ctx) {
  const listeners = new Set();
  let clientRows = [];
  let hostState = null;
  const stops = new Map();
  const refreshedParents = new Set();

  let snapshot = {
    rows: [],
    hostState: null,
    runGroups: [],
    activeSessions: null,
    hasLive: false,
  };

  const emit = () => {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
        /* ignore */
      }
    }
  };

  const rebuildMerged = () => {
    const map = new Map();
    if (Array.isArray(hostState?.runs)) {
      for (const run of hostState.runs) {
        if (run && run.childId) map.set(run.childId, { ...run });
      }
    }
    for (const run of clientRows) {
      if (!run || !run.childId) continue;
      const prev = map.get(run.childId);
      if (!prev) {
        map.set(run.childId, run);
      } else {
        map.set(run.childId, {
          ...prev,
          ...run,
          activity: prev.activity || run.activity,
          route: prev.route || run.route || '',
          steps: Math.max(prev.steps || 0, run.steps || 0),
          totalTokens: Math.max(prev.totalTokens || 0, run.totalTokens || 0),
          outputTokens: Math.max(prev.outputTokens || 0, run.outputTokens || 0),
          durationMs: Math.max(prev.durationMs || 0, run.durationMs || 0),
          promptPreview: prev.promptPreview || run.promptPreview || '',
          responsePreview: prev.responsePreview || run.responsePreview || '',
          teamMemberName: run.teamMemberName || prev.teamMemberName || '',
          teamTasks: (run.teamTasks && run.teamTasks.length > 0 ? run.teamTasks : prev.teamTasks) || [],
          runId: prev.runId || run.runId || '',
          stage: prev.stage || run.stage || 'draft',
          summary: prev.summary || run.summary || '',
          budget: prev.budget || run.budget,
          failover: prev.failover || run.failover || null,
          startedAt: prev.startedAt || run.startedAt || 0,
          emptyConclusion: prev.emptyConclusion || run.emptyConclusion,
          timeLocked: prev.timeLocked || run.timeLocked,
        });
      }
    }
    const rows = [...map.values()]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, BUDGET.SNAPSHOT_ROW_LIMIT);
    const runGroups = Array.isArray(hostState?.runGroups) ? hostState.runGroups : [];
    const activeSessions = Array.isArray(hostState?.activeSessions) ? hostState.activeSessions : null;
    const hasLive =
      rows.some((run) => run.activity === 'running') || runGroups.some((group) => group?.status === 'running');
    snapshot = { rows, hostState, runGroups, activeSessions, hasLive };
    emit();
  };

  const catalogOf = (binding, summary) => {
    try {
      const face = binding?.session?.projections?.faceOf?.('subagentCatalog');
      const snap = face?.getSnapshot?.();
      if (Array.isArray(snap)) return snap;
    } catch {
      /* fallback */
    }
    const pv = summary?.projectionValues ?? summary?.projections;
    if (Array.isArray(pv?.subagentCatalog)) return pv.subagentCatalog;
    if (Array.isArray(pv?.subagentCatalog?.head?.values)) return pv.subagentCatalog.head.values;
    return [];
  };

  const teamOf = (binding, summary) => {
    try {
      const face = binding?.session?.projections?.faceOf?.('agentTeam');
      const snap = face?.getSnapshot?.();
      if (snap && typeof snap === 'object') return snap;
    } catch {
      /* fallback */
    }
    const pv = summary?.projectionValues ?? summary?.projections;
    return pv?.agentTeam ?? null;
  };

  const reconcile = () => {
    const nextMap = new Map();
    const seenIds = new Set();
    try {
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      const listSnap = sessions?.list?.getSnapshot?.();
      const byId = listSnap?.byId ?? {};

      for (const summary of Object.values(byId)) {
        if (!summary || typeof summary.id !== 'string') continue;
        seenIds.add(summary.id);

        if (!summary.parentId && !refreshedParents.has(summary.id) && typeof sessions?.refreshProjections === 'function') {
          refreshedParents.add(summary.id);
          try {
            sessions.refreshProjections(summary.id).catch(() => {});
          } catch {
            /* ignore */
          }
        }

        const binding = sessions?.binding?.(summary.id);
        if (binding !== undefined && !stops.has(summary.id)) {
          try {
            const stopCat = binding.session.projections.faceOf('subagentCatalog').subscribe(reconcile);
            let stopTeam;
            try {
              stopTeam = binding.session.projections.faceOf('agentTeam').subscribe(reconcile);
            } catch {
              stopTeam = undefined;
            }
            stops.set(summary.id, () => {
              try {
                stopCat?.();
              } catch {
                /* ignore */
              }
              try {
                stopTeam?.();
              } catch {
                /* ignore */
              }
            });
          } catch {
            stops.set(summary.id, () => {});
          }
        }

        const catalog = catalogOf(binding, summary);
        const parentTeam = teamOf(binding, summary);
        for (const row of catalog) {
          const rowId = row?.id ?? row?.childId;
          const label = row?.label;
          if (typeof label !== 'string' || !label.startsWith(LABEL_PREFIX) || !rowId) continue;
          const childSummary = byId[rowId];
          const isRunning = row.activity === 'running' || childSummary?.running === true;
          const metrics = extractChildMetrics(childSummary, parentTeam, rowId);
          const parsed = parseRunLabel(label);
          nextMap.set(rowId, {
            sessionId: summary.id,
            sessionTitle: summary.displayTitle || summary.title || summary.id.slice(0, 8),
            cwd: summary.cwd || childSummary?.cwd || '',
            childId: rowId,
            runId: '',
            summary: '',
            activity: isRunning ? 'running' : row.activity ?? 'completed',
            mode: row.mode ?? 'continuable',
            createdAt: row.createdAt ?? row.childCreatedAt ?? childSummary?.createdAt ?? 0,
            startedAt: row.createdAt ?? row.childCreatedAt ?? childSummary?.createdAt ?? 0,
            stage: stageIdOf(parsed),
            ...parsed,
            ...metrics,
            failover: null,
            emptyConclusion: false,
            timeLocked: false,
          });
        }

        const pv = summary.projectionValues ?? summary.projections ?? {};
        const subLabel = pv.subagent?.label ?? pv.subagent?.identity?.label ?? '';
        if (typeof subLabel === 'string' && subLabel.startsWith(LABEL_PREFIX) && !nextMap.has(summary.id)) {
          const parentId = summary.parentId || '';
          const parentSummary = parentId ? byId[parentId] : undefined;
          const parentTeam = parentSummary ? teamOf(sessions?.binding?.(parentId), parentSummary) : null;
          const metrics = extractChildMetrics(summary, parentTeam, summary.id);
          const parsed = parseRunLabel(subLabel);
          nextMap.set(summary.id, {
            sessionId: parentId || summary.id,
            sessionTitle: parentSummary?.displayTitle || parentSummary?.title || (parentId ? parentId.slice(0, 8) : '历史会话'),
            cwd: summary.cwd || parentSummary?.cwd || '',
            childId: summary.id,
            runId: '',
            summary: '',
            activity: summary.running ? 'running' : 'completed',
            mode: pv.subagent?.mode ?? 'continuable',
            createdAt: summary.createdAt ?? summary.updatedAt ?? 0,
            startedAt: summary.createdAt ?? summary.updatedAt ?? 0,
            stage: stageIdOf(parsed),
            ...parsed,
            ...metrics,
            failover: null,
            emptyConclusion: false,
            timeLocked: false,
          });
        }
      }

      // Prune subscriptions and refresh markers for sessions removed from the host list.
      for (const [id, stopFn] of stops.entries()) {
        if (!seenIds.has(id)) {
          stops.delete(id);
          try {
            stopFn();
          } catch {
            /* ignore */
          }
        }
      }
      for (const id of refreshedParents) {
        if (!seenIds.has(id)) refreshedParents.delete(id);
      }
    } catch {
      return;
    }
    clientRows = [...nextMap.values()];
    rebuildMerged();
  };

  function mount() {
    ctx.effect(() => {
      reconcile();
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      let stopList;
      try {
        stopList = sessions?.list?.subscribe?.(reconcile);
      } catch {
        stopList = undefined;
      }
      return () => {
        try {
          stopList?.();
        } catch {
          /* ignore */
        }
        for (const stop of stops.values()) {
          try {
            stop();
          } catch {
            /* ignore */
          }
        }
        stops.clear();
        refreshedParents.clear();
      };
    }, 'expert-panel: run catalog watch');
  }

  return {
    mount,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      return snapshot;
    },
    setHostState(state) {
      hostState = state;
      rebuildMerged();
    },
  };
}
