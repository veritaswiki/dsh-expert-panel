import { EP_CSS, React, h } from './react-shim.js';
import {
  I18N_NS,
  I18nProvider,
  createTranslator,
  registerI18n,
  setDefaultTranslator,
  translate,
  useT,
} from './i18n.js';
import { buildSavePayload, hasRoster, normalizeConfig } from '../../lib/contracts.js';
import {
  callHostApi,
  createPanelStore,
  groupRuns,
  readLocalSettings,
  setHostModelService,
  useHostModelCatalog,
  writeLocalSettings,
} from './host.js';
import {
  Button,
  ConnectionBanner,
  DisconnectedState,
  FilterTabs,
  Icon,
  SegmentedControl,
  Skeleton,
  Toast,
  focusSafely,
  memoize,
  smoothScrollTo,
  useReducedMotion,
  useToast,
} from './ui-kit.js';
import { EmptyRoster, SettingsView } from './settings-view.js';
import { EmptyHistory, LiveStrip, RunCard, RunComposer, RunStats } from './monitor-view.js';

const PanelStyles = memoize(function PanelStyles() {
  return h('style', null, EP_CSS);
});

const EMPTY_PANEL_SNAPSHOT = Object.freeze({
  rows: [],
  hostState: null,
  runGroups: [],
  activeSessions: null,
  hasLive: false,
});

export function ExpertPanel({ sessionId, store, openSession, t: slotT }) {
  const inheritedT = useT();
  const t = typeof slotT === 'function' ? slotT : inheritedT;
  const currentSessionId = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : undefined;
  let panelSnap = EMPTY_PANEL_SNAPSHOT;
  try {
    panelSnap = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot) ?? EMPTY_PANEL_SNAPSHOT;
  } catch {
    panelSnap = EMPTY_PANEL_SNAPSHOT;
  }
  const { rows: allRuns, hostState, runGroups: hostRunGroups, activeSessions: rawActiveSessions } = panelSnap;

  const reduced = useReducedMotion();
  const hostCatalog = useHostModelCatalog();
  const toastCtl = useToast();
  const { toast, show: showToast, dismiss: dismissToast, pause: pauseToast, resume: resumeToast } = toastCtl;
  const [connection, setConnection] = React.useState({ status: 'connecting', error: '' });
  const [booted, setBooted] = React.useState(false);
  const [cfg, setCfg] = React.useState(() => readLocalSettings());
  const [activeTab, setActiveTab] = React.useState('monitor');
  const [hasSwitchedTab, setHasSwitchedTab] = React.useState(false);
  const [scope, setScope] = React.useState('auto');
  const [historyLimit, setHistoryLimit] = React.useState(20);
  const [pickedSessionId, setPickedSessionId] = React.useState('');
  const [focusSection, setFocusSection] = React.useState('');
  const [summonText, setSummonText] = React.useState('');
  const [summonBusy, setSummonBusy] = React.useState(false);
  const [stopBusy, setStopBusy] = React.useState(false);
  const [saveState, setSaveState] = React.useState({ status: 'idle', at: 0, error: '' });

  const cfgRef = React.useRef(cfg);
  const mountedRef = React.useRef(true);
  const hydratedRef = React.useRef(false);
  const savingRef = React.useRef(false);
  const saveFailedRef = React.useRef(false);
  const pendingSaveRef = React.useRef(null);
  const lastPayloadRef = React.useRef(null);
  const configVersionRef = React.useRef(0);
  const saveSeqRef = React.useRef(0);
  const inflightRef = React.useRef(Promise.resolve());
  const saveTimerRef = React.useRef(0);
  const focusTimerRef = React.useRef(0);
  const retryTimerRef = React.useRef(0);
  const toastApi = React.useMemo(() => ({ show: showToast, dismiss: dismissToast }), [showToast, dismissToast]);

  React.useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);

  /** Unified serialized settings PUT pipeline shared by hydration and live edits. */
  const commitSave = React.useCallback(
    (payload, { isHydration = false } = {}) => {
      lastPayloadRef.current = payload;
      const seq = ++saveSeqRef.current;
      savingRef.current = true;
      saveFailedRef.current = false;
      if (!isHydration && mountedRef.current) {
        setSaveState({ status: 'saving', at: 0, error: '' });
      }
      const task = inflightRef.current.then(async () => {
        try {
          if (seq !== saveSeqRef.current || (isHydration && configVersionRef.current > 0)) return;
          const res = await callHostApi('config', 'PUT', payload, 12000);
          if (seq !== saveSeqRef.current || (isHydration && configVersionRef.current > 0)) return;
          saveFailedRef.current = false;
          if (res?.state) {
            store.setHostState(res.state);
            if (res.state.config && !pendingSaveRef.current) {
              const merged = normalizeConfig(res.state.config);
              cfgRef.current = merged;
              if (mountedRef.current) setCfg(merged);
              writeLocalSettings(merged);
            }
          }
          if (!isHydration && mountedRef.current) {
            setSaveState({ status: 'saved', at: Date.now(), error: '' });
          }
        } catch (error) {
          if (seq !== saveSeqRef.current || (isHydration && configVersionRef.current > 0)) return;
          saveFailedRef.current = true;
          if (mountedRef.current) {
            setSaveState({
              status: 'error',
              at: Date.now(),
              error: error?.message || (isHydration ? t('本地阵容尚未同步到宿主') : t('同步失败')),
            });
            if (isHydration) {
              showToast(t('本地阵容尚未同步到宿主；可在设置页点「重试」。'), 'warn');
            }
          }
        } finally {
          if (seq === saveSeqRef.current) savingRef.current = false;
        }
      });
      inflightRef.current = task;
      return task;
    },
    [store, showToast, t],
  );

  const hydrateFromHost = React.useCallback(
    async (raw) => {
      if (!mountedRef.current || configVersionRef.current > 0) return;
      const hostCfg = normalizeConfig(raw);
      const localCfg = readLocalSettings();
      if (!hasRoster(hostCfg) && hasRoster(localCfg)) {
        cfgRef.current = localCfg;
        setCfg(localCfg);
        await commitSave(buildSavePayload(localCfg), { isHydration: true });
      } else {
        cfgRef.current = hostCfg;
        setCfg(hostCfg);
        writeLocalSettings(hostCfg);
      }
    },
    [commitSave],
  );

  const pollHost = React.useCallback(async () => {
    const versionAtStart = configVersionRef.current;
    try {
      const data = await callHostApi('state', 'GET', undefined, 9000);
      if (!mountedRef.current) return null;
      store.setHostState(data);
      setConnection({ status: 'online', error: '' });
      if (!hydratedRef.current) {
        hydratedRef.current = true;
        await hydrateFromHost(data.config);
      } else if (
        !savingRef.current &&
        !pendingSaveRef.current &&
        !saveFailedRef.current &&
        configVersionRef.current === versionAtStart &&
        data.config
      ) {
        const next = normalizeConfig(data.config);
        setCfg((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      }
      if (mountedRef.current) setBooted(true);
      return data;
    } catch (error) {
      if (!mountedRef.current) return null;
      setConnection({ status: 'offline', error: error.message || t('无法连接宿主') });
      setBooted(true);
      return null;
    }
  }, [hydrateFromHost, store, t]);

  React.useEffect(() => {
    mountedRef.current = true;
    let active = true;
    let inFlight = false;
    let timer = 0;
    let failures = 0;
    const tick = async () => {
      if (!active || inFlight) return;
      inFlight = true;
      try {
        if (document.visibilityState !== 'hidden') {
          const data = await pollHost();
          failures = data ? 0 : Math.min(failures + 1, 4);
        }
      } finally {
        inFlight = false;
      }
      if (!active) return;
      const base = store.getSnapshot().hasLive ? 2000 : 6000;
      const delay = document.visibilityState === 'hidden' ? 15000 : Math.min(base * (failures > 0 ? Math.pow(2, failures) : 1), 20000);
      clearTimeout(timer);
      timer = setTimeout(tick, delay);
    };
    tick();
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !inFlight) {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      mountedRef.current = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pollHost, store]);

  const flushSave = React.useCallback(() => {
    clearTimeout(saveTimerRef.current);
    const payload = pendingSaveRef.current;
    if (!payload) return;
    pendingSaveRef.current = null;
    commitSave(payload, { isHydration: false });
  }, [commitSave]);

  const handleSave = React.useCallback(
    (nextCfg) => {
      configVersionRef.current += 1;
      saveFailedRef.current = false;
      const payload = buildSavePayload(nextCfg);
      const display = normalizeConfig(nextCfg);
      cfgRef.current = display;
      setCfg(display);
      writeLocalSettings(display);
      pendingSaveRef.current = payload;
      lastPayloadRef.current = payload;
      setSaveState({ status: 'saving', at: 0, error: '' });
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(flushSave, 180);
    },
    [flushSave],
  );

  React.useEffect(
    () => () => {
      clearTimeout(saveTimerRef.current);
      clearTimeout(focusTimerRef.current);
      clearTimeout(retryTimerRef.current);
      const pending = pendingSaveRef.current;
      if (pending) {
        pendingSaveRef.current = null;
        inflightRef.current = inflightRef.current.then(() => callHostApi('config', 'PUT', pending)).catch(() => {});
      }
    },
    [],
  );

  const handleRetrySave = React.useCallback(() => {
    clearTimeout(saveTimerRef.current);
    configVersionRef.current += 1;
    saveFailedRef.current = false;
    pendingSaveRef.current = lastPayloadRef.current || buildSavePayload(cfgRef.current);
    flushSave();
  }, [flushSave]);

  const hostReportedSessions = Array.isArray(rawActiveSessions);
  const activeSessions = hostReportedSessions ? rawActiveSessions : [];
  const currentIsOnline = Boolean(
    currentSessionId && (hostReportedSessions ? activeSessions.some((s) => s.id === currentSessionId) : true),
  );
  const targetSession = React.useMemo(() => {
    if (currentSessionId && currentIsOnline) {
      const found = activeSessions.find((s) => s.id === currentSessionId);
      return { id: currentSessionId, title: found?.title || '', autoPicked: false };
    }
    if (pickedSessionId && activeSessions.some((s) => s.id === pickedSessionId)) {
      const found = activeSessions.find((s) => s.id === pickedSessionId);
      return { id: found.id, title: found.title || '', autoPicked: false };
    }
    if (activeSessions.length > 0) {
      const found = activeSessions.find((s) => s.status === 'running') || activeSessions[0];
      return { id: found.id, title: found.title || '', autoPicked: true };
    }
    return null;
  }, [currentSessionId, currentIsOnline, pickedSessionId, activeSessions]);

  const effectiveSessionId = targetSession?.id;
  const selectableSessions = !currentIsOnline && activeSessions.length > 1 ? activeSessions : [];

  const groups = React.useMemo(() => groupRuns(allRuns, hostRunGroups), [allRuns, hostRunGroups]);
  const liveGroups = groups.filter((group) => group.isLive);
  const historyGroups = groups.filter((group) => !group.isLive);
  const sessionGroups = groups.filter((group) => effectiveSessionId && group.sessionId === effectiveSessionId);
  const sessionHistory = sessionGroups.filter((group) => !group.isLive);
  const allHistory = historyGroups;
  const hasMultiSessionHistory = Boolean(effectiveSessionId && allHistory.length > sessionHistory.length);
  const effectiveScope = !hasMultiSessionHistory
    ? 'all'
    : scope === 'auto'
      ? sessionHistory.length > 0
        ? 'session'
        : 'all'
      : scope;
  const effectiveGroups = effectiveScope === 'session' ? sessionGroups : groups;
  const displayedHistory = effectiveScope === 'session' ? sessionHistory : allHistory;
  const rosterReady = hasRoster(cfg);
  const liveCount = liveGroups.length;
  const hostUnknown = connection.status === 'offline' && !hostState;

  const handleSummon = async () => {
    const command = summonText.trim();
    if (!command || summonBusy) return;
    if (connection.status === 'offline') {
      showToast(t('当前与宿主断连，恢复后即可发起评审。'), 'warn');
      return;
    }
    if (!effectiveSessionId) {
      showToast(t('当前没有在线会话；先打开一个对话，或直接输入 @专家。'), 'warn');
      return;
    }
    if (liveGroups.length > 0) {
      showToast(t('已有评审在运行；先收尾或等它结束。'), 'warn');
      return;
    }
    setSummonBusy(true);
    try {
      const res = await callHostApi('summon', 'POST', { sessionId: effectiveSessionId, command }, 20000);
      if (res.ok) {
        setSummonText('');
        showToast(String(res.text || t('已发起评审')).split('\n')[0], 'ok');
        await pollHost();
      } else {
        showToast(String(res.text || t('未能发起评审')), 'warn');
      }
    } catch (error) {
      showToast(error.message || t('未能发起评审'), 'error');
    } finally {
      setSummonBusy(false);
    }
  };

  const handleFollowup = React.useCallback(
    async (group, target, question) => {
      const targetSessionId = group.sessionId || effectiveSessionId;
      if (!targetSessionId || !target || !question) {
        showToast(t('当前会话不在线，无法从面板追问。'), 'warn');
        return false;
      }
      try {
        const res = await callHostApi('summon', 'POST', { sessionId: targetSessionId, command: `ask ${target} ${question}` }, 20000);
        if (res.ok) {
          showToast(String(res.text || t('已发送追问')).split('\n')[0], 'ok');
          await pollHost();
          return true;
        }
        showToast(String(res.text || t('追问未发送')), 'warn');
        return false;
      } catch (error) {
        showToast(error.message || t('追问未发送'), 'error');
        return false;
      }
    },
    [effectiveSessionId, pollHost, showToast, t],
  );

  const handleStop = React.useCallback(
    async (childId, targetSessionId) => {
      if (!childId && !targetSessionId) return;
      setStopBusy(true);
      try {
        await callHostApi('stop', 'POST', { childId, sessionId: targetSessionId || effectiveSessionId });
        showToast(t('已发送收尾信号；专家会汇总现有证据并释放主会话。'), 'ok');
        await pollHost();
      } catch (error) {
        showToast(error.message || t('收尾请求失败'), 'error');
      } finally {
        setStopBusy(false);
      }
    },
    [effectiveSessionId, pollHost, showToast, t],
  );

  const handleStopAll = async () => {
    const sessionIds = [...new Set(liveGroups.map((group) => group.sessionId).filter(Boolean))];
    if (sessionIds.length === 0) return;
    setStopBusy(true);
    try {
      await Promise.all(sessionIds.map((target) => callHostApi('stop', 'POST', { sessionId: target })));
      showToast(t('已发送全部收尾信号。'), 'ok');
      await pollHost();
    } catch (error) {
      showToast(error.message || t('全部收尾失败'), 'error');
    } finally {
      setStopBusy(false);
    }
  };

  const handleOpen = React.useCallback(
    (childId) => {
      if (childId) openSession(childId);
    },
    [openSession],
  );

  const handleTab = (next) => {
    if (next === activeTab) return;
    if (activeTab === 'settings') flushSave();
    setHasSwitchedTab(true);
    setActiveTab(next);
  };

  const handleConfigure = () => {
    setHasSwitchedTab(true);
    setActiveTab('settings');
    setFocusSection('draft');
    clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => setFocusSection(''), 600);
  };

  const handleRetryConnection = () => {
    setConnection({ status: 'connecting', error: '' });
    pollHost();
  };

  const handleRetryRun = React.useCallback(
    (summary) => {
      setActiveTab((prev) => {
        if (prev !== 'monitor') setHasSwitchedTab(true);
        return 'monitor';
      });
      if (summary) setSummonText(summary);
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(() => {
        const target = document.querySelector('.ep-composer .ep-textarea');
        smoothScrollTo(target, reduced, 'center');
        focusSafely(target);
      }, 80);
    },
    [reduced],
  );

  const subtitle = hostUnknown
    ? t('未连接到 DSH 宿主；恢复后会自动刷新阵容与评审进度。')
    : !rosterReady
      ? t('先选至少 1 位取证专家；系统不会预置任何模型。')
      : liveCount > 0
        ? t('{count} 个评审批次进行中 · 步数与有效工时收口保护已开启', { count: liveCount })
        : cfg.enableArbiter !== false
          ? t('① 独立取证 → ② 交叉互审 → ③ 终裁定稿')
          : t('① 独立取证 → ② 交叉互审（终裁已关闭）');
  const scopeItems = [
    { id: 'session', label: t('本会话'), count: sessionHistory.length },
    { id: 'all', label: t('全部'), count: allHistory.length },
  ];

  const header = h(
    'header',
    { className: 'ep-head' },
    h(
      'div',
      { className: 'ep-brand' },
      h('span', { className: 'ep-mark', 'aria-hidden': true }, h(Icon, { name: 'logo', size: 26 })),
      h('div', { className: 'ep-brand-copy' }, h('h1', null, t('DSH 专家团')), h('p', null, subtitle)),
    ),
    h(
      'div',
      { className: 'ep-head-right' },
      h(SegmentedControl, {
        items: [
          { id: 'monitor', label: t('运行'), badge: liveCount > 0 ? String(liveCount) : undefined },
          { id: 'settings', label: t('设置'), dot: !rosterReady && !hostUnknown },
        ],
        value: activeTab,
        onChange: handleTab,
        ariaLabel: t('DSH 专家团视图'),
      }),
    ),
  );

  const body =
    activeTab === 'settings'
      ? h(SettingsView, {
          cfg,
          hostCatalog,
          onSave: handleSave,
          saveState,
          onRetrySave: handleRetrySave,
          focusSection,
        })
      : !booted
        ? h('div', { className: 'ep-boot' }, h(Skeleton, { lines: 3 }), h(Skeleton, { lines: 2 }))
        : hostUnknown
          ? h('div', { className: 'ep-state-center' }, h(DisconnectedState, { error: connection.error, onRetry: handleRetryConnection }))
          : !rosterReady
            ? h(
                'div',
                { className: 'ep-state-center' },
                h(EmptyRoster, {
                  hostCatalog,
                  onConfigure: handleConfigure,
                  onReload: hostCatalog.reload,
                  arbiterEnabled: cfg.enableArbiter !== false,
                  hasSwitchedTab,
                }),
              )
            : h(
                'div',
                { className: `ep-monitor${hasSwitchedTab ? ' ep-view-from-left' : ' ep-content-in'}` },
                liveGroups.length > 1
                  ? h(LiveStrip, { groups: liveGroups, onStopAll: handleStopAll, busy: stopBusy })
                  : liveGroups.length === 0
                    ? h(RunComposer, {
                        cfg,
                        text: summonText,
                        onText: setSummonText,
                        onSubmit: handleSummon,
                        busy: summonBusy,
                        disabledReason:
                          connection.status === 'offline'
                            ? t('当前与宿主断连，恢复后即可发起评审。')
                            : effectiveSessionId
                              ? ''
                              : t('暂无在线会话；先打开一个对话，或在对话里直接输入 @专家。'),
                        targetSession,
                        selectableSessions,
                        onSelectSession: setPickedSessionId,
                        onOpenSettings: handleConfigure,
                        toast: toastApi,
                      })
                    : null,
                liveGroups.length > 0
                  ? h(
                      'div',
                      { className: 'ep-live-runs', id: 'ep-live-runs' },
                      ...liveGroups.map((group) =>
                        h(RunCard, {
                          key: group.runId,
                          group,
                          cfg,
                          live: true,
                          hasLive: true,
                          currentSessionId: effectiveSessionId,
                          stopBusy,
                          onOpen: handleOpen,
                          onStop: handleStop,
                          onFollowup: handleFollowup,
                          onRetry: handleRetryRun,
                          toast: toastApi,
                        }),
                      ),
                    )
                  : null,
                historyGroups.length > 0
                  ? h(
                      React.Fragment,
                      null,
                      h(RunStats, { groups: effectiveGroups }),
                      hasMultiSessionHistory || liveGroups.length > 0
                        ? h(
                            'div',
                            { className: 'ep-history-head' },
                            hasMultiSessionHistory
                              ? h(FilterTabs, {
                                  items: scopeItems,
                                  value: effectiveScope,
                                  onChange: (nextScope) => {
                                    setScope(nextScope);
                                    setHistoryLimit(20);
                                  },
                                  ariaLabel: t('评审记录范围'),
                                })
                              : h('span', { className: 'ep-history-label' }, t('历史记录')),
                            liveGroups.length > 0 ? h('span', { className: 'ep-history-hint' }, t('运行中的批次不计入历史')) : null,
                          )
                        : null,
                      displayedHistory.length > 0
                        ? h(
                            'div',
                            { key: effectiveScope, className: 'ep-history ep-content-in' },
                            ...displayedHistory.slice(0, historyLimit).map((group) =>
                              h(RunCard, {
                                key: group.runId,
                                group,
                                cfg,
                                live: false,
                                hasLive: liveGroups.length > 0,
                                currentSessionId: effectiveSessionId,
                                stopBusy,
                                onOpen: handleOpen,
                                onStop: handleStop,
                                onFollowup: handleFollowup,
                                onRetry: handleRetryRun,
                                toast: toastApi,
                              }),
                            ),
                            displayedHistory.length > historyLimit
                              ? h(
                                  'div',
                                  { className: 'ep-history-more' },
                                  h(Button, {
                                    variant: 'ghost',
                                    size: 'sm',
                                    icon: 'chevron',
                                    onClick: () => setHistoryLimit((n) => n + 20),
                                    children: t('显示更早的 {count} 条（剩余 {remaining} 条）', {
                                      count: Math.min(20, displayedHistory.length - historyLimit),
                                      remaining: displayedHistory.length - historyLimit,
                                    }),
                                  }),
                                )
                              : null,
                          )
                        : h(EmptyHistory, {
                            scope: effectiveScope,
                            otherCount: allHistory.length,
                            onShowAll: () => setScope('all'),
                          }),
                    )
                  : liveGroups.length === 0
                    ? h(EmptyHistory, { scope: effectiveScope })
                    : null,
              );

  return h(
    I18nProvider,
    { t },
    h(
      'div',
      { className: 'ep-scroll-shell' },
      h(PanelStyles),
      h(
        'div',
        { className: 'ep-panel' },
        header,
        hostUnknown ? null : h(ConnectionBanner, { status: connection.status, error: connection.error, onRetry: handleRetryConnection }),
        body,
        h(Toast, { toast, onDismiss: dismissToast, onPause: pauseToast, onResume: resumeToast }),
      ),
    ),
  );
}

export function apply(ctx) {
  const store = createPanelStore(ctx);
  store.mount();

  async function openExpertSession(childId) {
    if (!childId) return;
    try {
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      const ui = ctx.uiWorkspace ?? ctx.get?.('uiWorkspace');
      if (sessions?.list?.getSnapshot && !sessions.list.getSnapshot()?.byId?.[childId]) {
        if (typeof sessions.refresh === 'function') {
          await sessions.refresh().catch(() => {});
        }
      }
      if (ui && typeof ui.openSession === 'function') {
        try {
          ui.openSession(childId);
        } catch {
          ui.openSession({ sessionId: childId });
        }
      }
    } catch (error) {
      console.warn('expert-panel: openSession error', error);
    }
  }

  function ExpertPanelIcon(props) {
    const size = typeof props?.size === 'number' ? props.size : 18;
    return h(
      'span',
      {
        style: { position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
        title: translate('DSH 专家团'),
      },
      h(Icon, { name: 'logo', size }),
    );
  }

  // Bind this plugin's dictionaries to DSH's live locale service. The slot
  // entry below declares the namespace so DSH hands the panel a new `t` on
  // every language switch, re-rendering the whole tree without a reload.
  const localeService = (() => {
    try {
      return ctx.locale ?? ctx.get?.('locale');
    } catch {
      return undefined;
    }
  })();
  if (localeService) {
    setDefaultTranslator(createTranslator(localeService));
    try {
      ctx.effect(() => registerI18n({ locale: localeService }), 'expert-panel: dictionaries');
    } catch {
      registerI18n({ locale: localeService });
    }
  } else {
    try {
      ctx.inject(['locale'], (scope) => {
        if (!scope.locale) return;
        setDefaultTranslator(createTranslator(scope.locale));
        ctx.effect(() => registerI18n({ locale: scope.locale }), 'expert-panel: dictionaries');
      });
    } catch {
      /* Older hosts without a locale service keep the Chinese source copy. */
    }
  }
  const hasLocale = Boolean(localeService && localeService.register);
  const panelT = createTranslator(localeService);

  try {
    const ready = typeof ctx.get === 'function' ? ctx.get('modelDirectories') : null;
    if (ready) setHostModelService(ready);
  } catch {
    /* 未就绪：等下面的 inject */
  }
  ctx.inject(['modelDirectories'], (scope) => {
    setHostModelService(scope.modelDirectories);
    try {
      const catalog = scope.modelDirectories && scope.modelDirectories.catalog;
      if (catalog && typeof catalog.load === 'function') catalog.load().catch(() => {});
    } catch {
      /* 目录不可用时设置页显示降级提示 */
    }
  });

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      { name: 'main', key: 'expert-panel', ...(hasLocale ? { locale: I18N_NS } : {}) },
      (props) => h(ExpertPanel, { ...props, store, openSession: openExpertSession }),
    ),
  );
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: 'expert-panel',
        order: 16,
        label: () => panelT('DSH 专家团'),
      },
      ExpertPanelIcon,
    ),
  );
}
