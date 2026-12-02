import { React, h } from './react-shim.js';
import {
  BUDGET,
  CONCLUDED_STATUSES,
  STAGE_BY_ID,
  STATUS_TEXT,
  countFailovers,
  extractFailoverEvents,
  resolveEffectiveRoles,
  shortStageLabel,
  stageIdOf,
  stageLabelOf,
  statusTone,
} from '../../lib/contracts.js';
import { callHostApi } from './host.js';
import {
  AnimatedNumber,
  Button,
  Collapse,
  ConfirmButton,
  CopyButton,
  Icon,
  IconButton,
  Markdown,
  Meter,
  Pill,
  SegmentedControl,
  Skeleton,
  StatusDot,
  TargetChipTabs,
  autoGrowTextarea,
  focusSafely,
  formatCompactDuration,
  formatDuration,
  formatRelative,
  formatTokens,
  memoize,
  shortCwd,
  shortRoute,
  smoothScrollTo,
  useNow,
  useReducedMotion,
} from './ui-kit.js';

export function StageRail({ stages, live, compact }) {
  const list = Array.isArray(stages) ? stages : [];
  return h(
    'div',
    { className: ['ep-stages', compact ? 'ep-stages-compact' : '', live ? 'ep-stages-live' : ''].filter(Boolean).join(' '), role: 'list' },
    ...list.map((stage, index) => {
      const spec = STAGE_BY_ID[stage.id];
      const state = stage.state || 'pending';
      const experts = Array.isArray(stage.experts) ? stage.experts : [];
      const activeExperts = experts.filter((expert) => expert.failover?.role !== 'source');
      const failovers = countFailovers(experts);
      const stateText = STATUS_TEXT[state] || state;
      const node =
        state === 'done'
          ? h(Icon, { name: 'check', size: 13, className: 'ep-pop-in' })
          : state === 'failed' || state === 'error'
            ? h(Icon, { name: 'x', size: 13, className: 'ep-pop-in' })
            : state === 'interrupted'
              ? h(Icon, { name: 'stop', size: 10, className: 'ep-pop-in' })
              : state === 'degraded'
                ? h(Icon, { name: 'alert', size: 12, className: 'ep-pop-in' })
                : state === 'skipped'
                  ? h('span', { className: 'ep-stage-dash' }, '—')
                  : state === 'running'
                    ? h('span', { className: 'ep-stage-pulse' })
                    : h('span', null, spec ? spec.index : index + 1);
      return h(
        'div',
        {
          key: stage.id || index,
          className: `ep-stage ep-stage-${state}${stage.id === 'arbiter' && state === 'skipped' ? ' ep-stage-off' : ''}`,
          role: 'listitem',
          'aria-current': state === 'running' ? 'step' : undefined,
          title: spec ? spec.desc : undefined,
        },
        h('span', { className: 'ep-stage-node' }, node),
        h(
          'div',
          { className: 'ep-stage-copy' },
          h('span', { className: 'ep-stage-title' }, spec ? spec.title : stage.label || stage.id),
          h(
            'span',
            { className: 'ep-stage-meta' },
            h('span', { className: `ep-stage-state ep-tone-${statusTone(state)}` }, stateText),
            stage.id === 'draft' && activeExperts.length > 0 ? h('span', null, ` · ${activeExperts.length} 位`) : null,
            stage.id !== 'draft' && (activeExperts.length > 0 || experts.length > 0)
              ? (() => {
                  const shown = activeExperts.length > 0 ? activeExperts : experts;
                  const label = shown.length > 1 ? `${shown[0].label || '专家'} 等 ${shown.length} 位` : shown[0].label || '专家';
                  return h('span', { title: shown.map((e) => e.route).filter(Boolean).join('\n') }, ` · ${label}`);
                })()
              : null,
            failovers > 0 ? h('span', { className: 'ep-stage-failover' }, ` · ${failovers} 灾备`) : null,
            stage.id === 'arbiter' && state === 'skipped' ? h('span', null, ' · 只跑前两轮') : null,
          ),
        ),
      );
    }),
  );
}

export function EmptyHistory({ scope, otherCount = 0, onShowAll }) {
  return h(
    'section',
    { className: 'ep-empty-history ep-content-in' },
    h('div', { className: 'ep-empty-history-icon' }, h(Icon, { name: 'layers', size: 20 })),
    h('h3', null, scope === 'session' ? '当前会话还没有评审记录' : '还没有评审记录'),
    h(
      'p',
      null,
      scope === 'session'
        ? '在上方输入问题即可开始，或在对话里直接说「@专家 帮我看看」。'
        : '遇到复杂排障或方案分歧时，随时在上方发起；结论会自动沉淀在这里。',
    ),
    scope === 'session' && otherCount > 0 && onShowAll
      ? h(
          'div',
          { className: 'ep-empty-history-actions' },
          h(Button, { variant: 'secondary', size: 'sm', icon: 'layers', onClick: onShowAll, children: `查看全部 ${otherCount} 条记录` }),
        )
      : null,
  );
}

export function RunStats({ groups }) {
  const stats = React.useMemo(() => {
    const list = Array.isArray(groups) ? groups : [];
    let steps = 0;
    let tokens = 0;
    let failovers = 0;
    for (const group of list) {
      let groupSteps = Number(group.steps) || 0;
      let groupTokens = Number(group.tokens) || 0;
      if (groupSteps === 0 && groupTokens === 0) {
        const seen = new Set();
        for (const run of Array.isArray(group.runs) ? group.runs : []) {
          if (seen.has(run.childId)) continue;
          seen.add(run.childId);
          groupSteps += Number(run.steps) || 0;
          groupTokens += Number(run.totalTokens) || 0;
        }
      }
      steps += groupSteps;
      tokens += groupTokens;
      failovers += Number(group.failoverCount) || 0;
    }
    return { count: list.length, steps, tokens, failovers };
  }, [groups]);

  return h(
    'div',
    { className: 'ep-run-stats' },
    h('span', { className: 'ep-run-stats-label' }, '概览'),
    h('span', { className: 'ep-stat-inline' }, h(AnimatedNumber, { value: stats.count }), h('span', null, ' 次评审')),
    h('span', { className: 'ep-stat-inline' }, h(AnimatedNumber, { value: stats.steps }), h('span', null, ' 步')),
    h('span', { className: 'ep-stat-inline' }, h(AnimatedNumber, { value: stats.tokens, format: (n) => formatTokens(n) }), h('span', null, ' tokens')),
    stats.failovers > 0
      ? h('span', { className: 'ep-stat-inline ep-stat-warn' }, h(Icon, { name: 'route', size: 12 }), h(AnimatedNumber, { value: stats.failovers }), h('span', null, ' 次灾备'))
      : null,
  );
}

export function RunComposer({ cfg, text, onText, onSubmit, busy, disabledReason, targetSession, selectableSessions = [], onSelectSession, onOpenSettings, toast }) {
  const ref = React.useRef(null);
  const disabled = Boolean(disabledReason);
  const { panelists, reviewer, finalExpert } = resolveEffectiveRoles(cfg);

  React.useEffect(() => {
    autoGrowTextarea(ref.current, 160);
  }, [text]);

  return h(
    'section',
    { className: 'ep-composer' },
    h(
      'div',
      { className: 'ep-composer-head' },
      h('span', { className: 'ep-composer-title' }, h(Icon, { name: 'spark', size: 15 }), '发起一次多轮评审'),
      h(
        'button',
        { type: 'button', className: 'ep-composer-preset', onClick: onOpenSettings, title: '打开设置调整阵容' },
        h('span', null, `① ${panelists.length} 位取证`),
        h('span', { className: 'ep-composer-arrow', 'aria-hidden': true }, '→'),
        h('span', null, `② ${reviewer?.label || '互审'}`),
        cfg.enableArbiter !== false ? h('span', { className: 'ep-composer-arrow', 'aria-hidden': true }, '→') : null,
        cfg.enableArbiter !== false ? h('span', null, `③ ${finalExpert?.label || '终裁'}`) : h('span', { className: 'ep-composer-off' }, '终裁已关闭'),
        h(Icon, { name: 'chevronRight', size: 12, className: 'ep-composer-preset-chevron' }),
      ),
    ),
    h(
      'div',
      { className: 'ep-composer-body' },
      h('textarea', {
        ref,
        className: 'ep-textarea',
        rows: 2,
        value: text,
        placeholder: '描述卡点、报错或方案分歧；也可以在对话里直接说「@专家 帮我看看」…',
        onChange: (event) => onText(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.currentTarget.blur();
          } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
            event.preventDefault();
            onSubmit();
          }
        },
        'aria-label': '描述要评审的问题',
        disabled: disabled || busy,
      }),
      h(
        'div',
        { className: 'ep-composer-actions' },
        h(CopyButton, {
          text: '@专家 ',
          label: '复制 @专家',
          copiedLabel: '已复制',
          variant: 'ghost',
          size: 'sm',
          toast,
          toastMessage: '已复制「@专家 」，粘贴到对话输入框即可。',
        }),
        h(Button, {
          variant: 'primary',
          size: 'md',
          icon: 'play',
          loading: busy,
          disabled: disabled || !text.trim(),
          onClick: onSubmit,
          children: busy ? '发起中…' : '发起评审',
        }),
      ),
    ),
    h(
      'div',
      { className: 'ep-composer-foot' },
      disabledReason
        ? h('p', { className: 'ep-composer-hint ep-composer-hint-warn' }, h(Icon, { name: 'alert', size: 12 }), disabledReason)
        : h(
            'p',
            { className: 'ep-composer-hint' },
            targetSession?.autoPicked && targetSession.title
              ? `Enter 发起至「${targetSession.title}」· Shift+Enter 换行 · 含步数与有效工时收口保护`
              : 'Enter 发起 · Shift+Enter 换行 · 全程有步数与有效工时收口保护',
          ),
      selectableSessions.length > 1 && onSelectSession
        ? h(
            'label',
            { className: 'ep-session-picker' },
            h('span', null, '目标会话'),
            h(
              'select',
              {
                className: 'ep-session-select',
                value: targetSession?.id || '',
                onChange: (event) => onSelectSession(event.target.value),
                'aria-label': '选择发起评审的目标会话',
              },
              ...selectableSessions.map((session) =>
                h('option', { key: session.id, value: session.id }, session.title || session.id.slice(0, 8)),
              ),
            ),
          )
        : null,
    ),
  );
}

export function LiveStrip({ groups, onStopAll, busy }) {
  const reduced = useReducedMotion();
  const now = useNow(1000, groups.length > 0);
  const first = groups[0];
  const elapsed = first ? Math.max(0, now - (first.startedAt || now)) : 0;
  const stage = first?.activeStage ? stageLabelOf(first.activeStage) : '准备中';
  return h(
    'section',
    { className: 'ep-live-strip ep-content-in' },
    h('span', { className: 'ep-live-dot' }),
    h(
      'div',
      { className: 'ep-live-copy' },
      h('strong', null, `评审进行中 · ${groups.length} 个批次`),
      h('span', null, `${stage} · 已运行 ${formatDuration(elapsed)} · 预算与收口保护已开启`),
    ),
    h(
      'div',
      { className: 'ep-live-actions' },
      h(Button, {
        variant: 'ghost',
        size: 'sm',
        icon: 'layers',
        onClick: () => smoothScrollTo(document.getElementById('ep-live-runs'), reduced, 'start'),
        children: '查看进度',
      }),
      h(ConfirmButton, {
        label: '全部收尾',
        confirmLabel: '停止所有运行中的专家，已产出的证据会保留并汇总。',
        onConfirm: onStopAll,
        busy,
        icon: 'stop',
        size: 'sm',
      }),
    ),
  );
}

function ExpertRow({ expert, source, run, cfg, live, onOpen }) {
  const failover = expert.failover || run?.failover;
  const isSource = failover && failover.role === 'source';
  const failoverHistory = extractFailoverEvents(expert).length > 0 ? extractFailoverEvents(expert) : extractFailoverEvents(run);
  const failoverSources = failoverHistory.filter((event) => event?.role === 'source' && event.from && event.to);
  const failoverTitle =
    failoverSources.length > 0
      ? failoverSources.map((event) => `原路由 ${event.from} 首步无输出（${event.reason || 'error'}），已自动切换至 ${event.to}`).join('\n')
      : '';
  const steps = Number(expert.steps) || 0;
  const maxSteps = Number(expert.maxSteps) || cfg.maxStepsPerExpert || BUDGET.DEFAULT_STEPS;
  const activeWorkMs = Number(expert.activeWorkMs) || 0;
  const timeoutMs = (cfg.expertTimeoutSeconds || BUDGET.DEFAULT_TIMEOUT_S) * 1000;
  const stepLocked = expert.stepLocked === true || steps >= maxSteps;
  const timeLocked = expert.timeLocked === true;
  const running = expert.activity === 'running';
  const locked = running && (stepLocked || timeLocked);
  const tool = run?.currentTool || '';
  const doneText = expert.activity === 'error' ? '失败' : expert.activity === 'interrupted' ? '已收尾' : '已完成';

  return h(
    'div',
    { className: `ep-expert-row${running ? ' ep-expert-row-live' : ''}${isSource ? ' ep-expert-row-source' : ''}` },
    h(
      'div',
      { className: 'ep-expert-main' },
      h(
        'div',
        { className: 'ep-expert-top' },
        h(StatusDot, { status: locked ? 'locked' : expert.activity || (running ? 'running' : 'completed') }),
        h('span', { className: 'ep-expert-name' }, expert.label || '专家'),
        h('code', { className: 'ep-expert-route', title: expert.route }, shortRoute(expert.route)),
        failover && !isSource
          ? h(Pill, { tone: 'warn', icon: 'route', title: failoverTitle || `原路由 ${failover.from} 首步无输出（${failover.reason || 'error'}），已自动切换至 ${failover.to}` }, '路由灾备')
          : null,
        failover && !isSource ? h('span', { className: 'ep-expert-failover-note' }, `接替 ${shortRoute(failover.from)}`) : null,
        isSource ? h(Pill, { tone: 'muted', icon: 'route', title: failoverTitle || undefined }, '原路由失败') : null,
        isSource && failover?.to ? h('span', { className: 'ep-expert-failover-note' }, `→ ${shortRoute(failover.to)} 接替`) : null,
        running && tool
          ? h(
              'span',
              { key: `${locked ? 'lock:' : 'tool:'}${tool}`, className: `ep-tool-chip${locked ? ' ep-tool-chip-locked' : ''}`, title: locked ? `收尾中：${tool}` : tool },
              h('span', { className: 'ep-tool-dot' }),
              h('span', { className: 'ep-tool-text' }, locked ? `收尾中：${tool}` : tool),
            )
          : running
            ? h('span', { key: locked ? 'lock:idle' : 'idle', className: `ep-tool-chip ep-tool-idle${locked ? ' ep-tool-chip-locked' : ''}` }, h('span', { className: 'ep-tool-text' }, locked ? '正在收口' : '推理中'))
            : null,
        !running ? h('span', { className: 'ep-expert-done' }, doneText) : null,
      ),
      live && running
        ? h(
            'div',
            { className: 'ep-expert-meters' },
            h(Meter, {
              label: '步数',
              value: steps,
              max: maxSteps,
              marker: BUDGET.NUDGE_RATIO,
              locked: stepLocked,
              tone: stepLocked ? 'warn' : 'accent',
              lockLabel: '100% 锁工具',
              formatValue: (value, max) => `${Math.round(value)} / ${Math.round(max)} 步`,
              hint: '60% 提示收口 · 100% 锁定工具',
            }),
            h(Meter, {
              label: '有效工时',
              value: activeWorkMs,
              max: timeoutMs,
              marker: BUDGET.TIME_LOCK_RATIO,
              locked: timeLocked,
              tone: timeLocked ? 'warn' : 'muted',
              lockLabel: '70% 锁工具',
              formatValue: (value, max) => `${formatCompactDuration(value)} / ${formatCompactDuration(max)}`,
              hint: '有效工时不含工具等待 · 70% 锁定工具',
            }),
            stepLocked || timeLocked
              ? h('span', { className: 'ep-expert-lockline ep-content-in' }, h(Icon, { name: 'lock', size: 11 }), stepLocked ? '步数已达上限，正在收口' : '有效工时已达 70%，正在收口')
              : null,
          )
        : h(
            'div',
            { className: 'ep-expert-meters ep-expert-meters-static' },
            h('span', null, `${steps} 步`),
            h('span', null, formatCompactDuration(Number(run?.durationMs) || activeWorkMs)),
            h('span', null, `${formatTokens(Number(run?.totalTokens) || 0)} tok`),
            failover && !isSource ? h('span', { className: 'ep-expert-failover-note' }, `${shortRoute(failover.from)} → ${shortRoute(failover.to)}`) : null,
          ),
    ),
    h(IconButton, { icon: 'external', label: `打开 ${expert.label || '专家'} 子会话`, onClick: () => onOpen(expert.childId), size: 14 }),
    source
      ? h(
          'div',
          { className: 'ep-expert-source' },
          h(Icon, { name: 'route', size: 11 }),
          h('span', null, `原路由 ${source.label || '专家'} 首步无输出（${source.failover?.reason || 'error'}）`),
          h('button', { type: 'button', className: 'ep-expert-source-link', onClick: () => onOpen(source.childId) }, '查看原路由轨迹'),
        )
      : null,
  );
}

function FollowupComposer({ open, experts, target, onTarget, text, onText, onSend, busy, error, onClose }) {
  const wrapRef = React.useRef(null);
  const ref = React.useRef(null);
  const selectable = React.useMemo(() => {
    const liveTargets = experts.filter((expert) => expert.failover?.role !== 'source');
    return liveTargets.length > 0 ? liveTargets : experts;
  }, [experts]);
  const targetItems = React.useMemo(
    () =>
      selectable.map((expert) => ({
        id: expert.childId,
        label: `${expert.label || '专家'}${expert.stageId ? ` · ${shortStageLabel(expert.stageId)}` : expert.stageLabel ? ` · ${expert.stageLabel}` : ''}`,
      })),
    [selectable],
  );
  const activeExpert = selectable.find((expert) => expert.childId === target) || selectable[0];

  React.useEffect(() => {
    if (!open) return undefined;
    const focusInput = (respectInside) => {
      if (respectInside && wrapRef.current && wrapRef.current.contains(document.activeElement)) return;
      focusSafely(ref.current, { preventScroll: true });
    };
    const raf = requestAnimationFrame(() => focusInput(false));
    const timer = setTimeout(() => focusInput(true), 180);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [open]);

  React.useEffect(() => {
    autoGrowTextarea(ref.current, 140);
  }, [text]);

  return h(
    'div',
    { ref: wrapRef, className: 'ep-followup' },
    h(TargetChipTabs, {
      items: targetItems,
      value: target,
      onChange: onTarget,
      ariaLabel: '选择追问对象',
      className: 'ep-followup-targets',
    }),
    h(
      'div',
      { className: 'ep-followup-row' },
      h('textarea', {
        ref,
        rows: 2,
        className: 'ep-textarea ep-followup-input',
        placeholder: activeExpert ? `向 ${activeExpert.label || '专家'} 补充约束或追问（Enter 发送，Esc 取消）` : '补充约束或追问本次评审（Enter 发送，Esc 取消）',
        value: text,
        onChange: (event) => onText(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
          } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
            event.preventDefault();
            onSend();
          }
        },
        'aria-label': '输入追问内容',
        disabled: busy,
      }),
      h(Button, { variant: 'primary', size: 'sm', icon: 'message', loading: busy, disabled: !text.trim() || !target, onClick: onSend, children: busy ? '发送中…' : '发送追问' }),
      h(Button, { variant: 'ghost', size: 'sm', onClick: onClose, children: '取消' }),
    ),
    h(
      Collapse,
      { open: Boolean(error) },
      h('p', { key: error || 'none', className: `ep-followup-error${error ? ' ep-nudge' : ''}` }, h(Icon, { name: 'alert', size: 12 }), error),
    ),
  );
}

const DETAIL_TABS = [
  { id: 'verdict', label: '裁决' },
  { id: 'trail', label: '轨迹' },
  { id: 'packet', label: '任务单' },
];

function DetailError({ message, onRetry }) {
  return h(
    'div',
    { className: 'ep-detail-error' },
    h(Icon, { name: 'alert', size: 13 }),
    message,
    h(Button, { variant: 'ghost', size: 'sm', icon: 'refresh', onClick: onRetry, children: '重试' }),
  );
}

export const RunCard = memoize(
  function RunCard({ group, cfg, live, hasLive, currentSessionId, stopBusy, onOpen, onStop, onFollowup, onRetry, toast }) {
    const [expanded, setExpanded] = React.useState(false);
    const [detailTab, setDetailTab] = React.useState('verdict');
    const [detailDir, setDetailDir] = React.useState('right');
    const [selectedChild, setSelectedChild] = React.useState(group.finalChildId || group.experts[0]?.childId || '');
    const [detailByChild, setDetailByChild] = React.useState({});
    const [detailLoading, setDetailLoading] = React.useState('');
    const [detailErrorByChild, setDetailErrorByChild] = React.useState({});
    const [followupOpen, setFollowupOpen] = React.useState(false);
    const [followupText, setFollowupText] = React.useState('');
    const [followupTarget, setFollowupTarget] = React.useState(group.finalChildId || group.experts[0]?.childId || '');
    const [followupBusy, setFollowupBusy] = React.useState(false);
    const [followupError, setFollowupError] = React.useState('');
    const mountedRef = React.useRef(true);
    const detailCacheRef = React.useRef({});
    const detailInflightRef = React.useRef(new Set());
    const now = useNow(1000, live);

    React.useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
      };
    }, []);

    const runByChild = React.useMemo(() => {
      const map = new Map();
      for (const run of Array.isArray(group.runs) ? group.runs : []) map.set(run.childId, run);
      return map;
    }, [group.runs]);

    const experts = Array.isArray(group.experts) ? group.experts : [];
    const fallbackChildId = group.finalChildId || experts.find((e) => e.failover?.role !== 'source')?.childId || experts[0]?.childId || '';

    React.useEffect(() => {
      if (!selectedChild || !experts.some((expert) => expert.childId === selectedChild)) {
        if (fallbackChildId) setSelectedChild(fallbackChildId);
      }
      if (!followupTarget || !experts.some((expert) => expert.childId === followupTarget)) {
        if (fallbackChildId) setFollowupTarget(fallbackChildId);
      }
    }, [fallbackChildId, experts, selectedChild, followupTarget]);

    const finalText = group.finalText || '';
    const isTruncated = finalText.length > 680;
    const previewText = isTruncated ? `${finalText.slice(0, 680).trimEnd()}…` : finalText;
    const stageTitle = group.activeStage
      ? stageLabelOf(group.activeStage)
      : group.single
        ? stageLabelOf(stageIdOf(group.runs[0] || {}))
        : group.tier === 'followup'
          ? '多轮追问'
          : '多轮评审';
    const elapsed = Math.max(0, now - (group.startedAt || now));
    const degraded = (Array.isArray(group.stages) ? group.stages : []).some((stage) => stage.state === 'degraded');
    const title = live
      ? `评审进行中 · ${stageTitle}`
      : group.status === 'error'
        ? '评审中断'
        : group.status === 'interrupted'
          ? '评审已收尾'
          : degraded
            ? '评审完成 · 部分专家失败'
            : group.tier === 'followup'
              ? '追问完成'
              : group.single
                ? '历史记录'
                : '评审完成';
    const subtitle = group.summary || group.sessionTitle || '多轮评审';
    const meta = [
      formatRelative(group.startedAt) || '刚刚',
      !live && group.durationMs > 0 ? formatDuration(group.durationMs) : '',
      group.steps > 0 ? `${group.steps} 步` : '',
      group.tokens > 0 ? `${formatTokens(group.tokens)} tokens` : '',
      group.failoverCount > 0 ? `${group.failoverCount} 次灾备` : '',
    ].filter(Boolean);

    const loadDetail = React.useCallback(async (childId, force = false) => {
      if (!childId) return;
      if (!force && detailCacheRef.current[childId]) return;
      if (detailInflightRef.current.has(childId)) return;
      detailInflightRef.current.add(childId);
      setDetailLoading(childId);
      setDetailErrorByChild((prev) => (prev[childId] ? { ...prev, [childId]: '' } : prev));
      try {
        const data = await callHostApi(`detail?childId=${encodeURIComponent(childId)}`);
        if (!mountedRef.current) return;
        detailCacheRef.current[childId] = data;
        setDetailByChild((prev) => ({ ...prev, [childId]: data }));
      } catch (error) {
        if (!mountedRef.current) return;
        setDetailErrorByChild((prev) => ({ ...prev, [childId]: error.message || '无法读取子会话轨迹' }));
      } finally {
        detailInflightRef.current.delete(childId);
        if (mountedRef.current) setDetailLoading((cur) => (cur === childId ? '' : cur));
      }
    }, []);

    const selectedExpertSteps = experts.find((expert) => expert.childId === selectedChild)?.steps || 0;
    React.useEffect(() => {
      if (expanded && (detailTab !== 'verdict' || !finalText)) {
        loadDetail(selectedChild, live && selectedExpertSteps > 0);
      }
    }, [expanded, detailTab, selectedChild, finalText, live, selectedExpertSteps, loadDetail]);

    const switchDetailTab = (next) => {
      if (next === detailTab) return;
      const prevIdx = DETAIL_TABS.findIndex((t) => t.id === detailTab);
      const nextIdx = DETAIL_TABS.findIndex((t) => t.id === next);
      setDetailDir(nextIdx >= prevIdx ? 'right' : 'left');
      setDetailTab(next);
      if (next !== 'verdict') loadDetail(selectedChild, live);
    };

    const sendFollowup = async () => {
      if (!followupText.trim() || !followupTarget) return;
      setFollowupBusy(true);
      setFollowupError('');
      const ok = await onFollowup(group, followupTarget, followupText.trim());
      if (!mountedRef.current) return;
      setFollowupBusy(false);
      if (ok) {
        setFollowupText('');
        setFollowupOpen(false);
      } else {
        setFollowupError('发送失败，内容已保留；可重试或打开子会话继续。');
      }
    };

    const selectedDetail = detailByChild[selectedChild];
    const selectedDetailError = detailErrorByChild[selectedChild] || '';
    const selectedExpert = experts.find((expert) => expert.childId === selectedChild) || experts[0];
    const trailItems = React.useMemo(
      () =>
        experts.map((expert) => ({
          id: expert.childId,
          label: `${expert.label || '专家'}${expert.stageId ? ` · ${shortStageLabel(expert.stageId)}` : expert.stageLabel ? ` · ${expert.stageLabel}` : ''}`,
        })),
      [experts],
    );
    const baseVisible = live ? experts : experts.slice(0, 6);
    const sourceForTarget = new Map();
    for (const target of baseVisible) {
      const fo = target.failover;
      if (!fo || fo.role !== 'target' || !fo.from || !fo.to) continue;
      const source = baseVisible.find(
        (candidate) =>
          candidate.childId !== target.childId &&
          candidate.failover?.role === 'source' &&
          candidate.failover.from === fo.from &&
          candidate.failover.to === fo.to,
      );
      if (source) sourceForTarget.set(target.childId, source);
    }
    const hiddenSources = new Set([...sourceForTarget.values()].map((source) => source.childId));
    const visibleExperts = baseVisible.filter((expert) => !hiddenSources.has(expert.childId));
    const degradedStage = !live ? (Array.isArray(group.stages) ? group.stages : []).find((stage) => stage.state === 'degraded') : null;
    const degradedExperts = Array.isArray(degradedStage?.experts) ? degradedStage.experts : [];
    const degradedDone = degradedExperts.filter((expert) => expert.emptyConclusion !== true && CONCLUDED_STATUSES.has(expert.activity)).length;
    const degradedFailed = degradedExperts.filter((expert) => expert.activity === 'error').length;
    const finalStageId = group.finalRun
      ? stageIdOf(group.finalRun)
      : group.tier === 'followup'
        ? 'followup'
        : group.tier === 'review_no_arbiter'
          ? 'review'
          : (Array.isArray(group.stages) ? group.stages : []).some((s) => s.id === 'arbiter' && s.state !== 'skipped' && s.experts?.length > 0)
            ? 'arbiter'
            : experts[0]?.stageId || 'draft';
    const finalStageShort = shortStageLabel(finalStageId);
    const degradedSummary =
      degradedStage && degradedExperts.length > 0
        ? `${degradedDone}/${degradedExperts.length} 位已产出结论${degradedFailed > 0 ? `，${degradedFailed} 位失败` : '，其余未完成'}；${finalStageShort === '终裁' ? '终裁' : '汇总'}基于现有材料完成。`
        : '';
    const canInspect = experts.length > 0 || Boolean(finalText) || expanded;
    const openSessionTarget = expanded && detailTab === 'trail' && selectedChild ? selectedChild : group.finalChildId;
    const openSessionLabel =
      expanded && detailTab === 'trail' && selectedExpert
        ? `打开 ${selectedExpert.label} 会话`
        : `打开${finalStageShort}会话`;
    const detailMetaText = group.finalRun
      ? `${finalStageShort} · ${group.finalRun.expert}`
      : experts.length === 1
        ? `${shortStageLabel(experts[0].stageId || finalStageId)} · ${experts[0].label}`
        : `${experts.length} 位专家`;

    return h(
      'article',
      { className: `ep-run${live ? ' ep-run-live' : ''}${group.status === 'error' ? ' ep-run-error' : ''}`, 'aria-busy': live ? true : undefined },
      h(
        'header',
        { className: 'ep-run-head' },
        h(
          'div',
          { className: 'ep-run-head-main' },
          h(
            'div',
            { className: 'ep-run-title-row' },
            h(StatusDot, { status: live ? 'running' : degraded ? 'degraded' : group.status }),
            h('h3', { className: 'ep-run-title' }, title),
            live ? h('span', { className: 'ep-run-elapsed' }, formatDuration(elapsed)) : null,
          ),
          h('p', { className: 'ep-run-subtitle', title: subtitle }, subtitle),
        ),
        h(
          'div',
          { className: 'ep-run-head-meta' },
          group.sessionId && group.sessionId !== currentSessionId
            ? h(Pill, { tone: 'muted', icon: 'layers', title: `所属主会话：${group.sessionTitle || group.sessionId}` }, shortCwd(group.sessionTitle) || '其他会话')
            : null,
          h('span', { className: 'ep-run-meta' }, meta.join(' · ')),
        ),
      ),
      group.single
        ? h(
            'div',
            { className: 'ep-single-stage' },
            h(Pill, { tone: 'muted', icon: 'file' }, stageLabelOf(stageIdOf(group.runs[0] || {}))),
            h('span', null, group.experts[0]?.label || '专家'),
            h('code', null, shortRoute(group.experts[0]?.route || '')),
          )
        : h(StageRail, { stages: group.stages, live, compact: !live }),
      degradedSummary ? h('p', { className: 'ep-run-degraded-note' }, h(Icon, { name: 'alert', size: 12 }), degradedSummary) : null,
      live
        ? h(
            'div',
            { className: 'ep-expert-list' },
            ...visibleExperts.map((expert) => h(ExpertRow, { key: expert.childId, expert, source: sourceForTarget.get(expert.childId), run: runByChild.get(expert.childId), cfg, live: true, onOpen })),
          )
        : null,
      !live && finalText
        ? h(
            Collapse,
            { open: !expanded },
            h(
              'div',
              { className: 'ep-verdict' },
              h('div', { className: 'ep-verdict-head' }, h('span', { className: 'ep-verdict-label' }, h(Icon, { name: 'gavel', size: 13 }), group.tier === 'followup' ? '追问结论' : '裁决与指派单')),
              h(Markdown, { text: previewText }),
              isTruncated
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ep-verdict-more',
                      onClick: () => {
                        setDetailTab('verdict');
                        setExpanded(true);
                      },
                    },
                    '展开完整指派单',
                    h(Icon, { name: 'chevron', size: 12 }),
                  )
                : null,
              group.emptyConclusion ? h('p', { className: 'ep-verdict-warn' }, h(Icon, { name: 'alert', size: 12 }), '本轮未产出正式正文，以上为推理摘要兜底。') : null,
            ),
          )
        : !live && !finalText
          ? h('div', { className: 'ep-verdict-empty' }, h(Icon, { name: 'file', size: 15 }), h('span', null, group.status === 'error' ? '评审中断，未生成指派单；可查看轨迹排查原因。' : '本次评审还没有可展示的正文。'))
          : null,
      live && group.emptyConclusion
        ? h('div', { className: 'ep-verdict-warn ep-verdict-warn-live' }, h(Icon, { name: 'alert', size: 12 }), '有专家已收尾但未产出正式正文，已保留推理摘要。')
        : null,
      h(
        Collapse,
        { open: expanded, lazy: true },
        h(
          'div',
          { className: 'ep-detail' },
          h(
            'div',
            { className: 'ep-detail-head' },
            h(SegmentedControl, {
              items: DETAIL_TABS,
              value: detailTab,
              onChange: switchDetailTab,
              ariaLabel: '评审详情',
              variant: 'small',
            }),
            h('div', { className: 'ep-detail-meta' }, detailMetaText),
          ),
          detailTab === 'verdict'
            ? h(
                'div',
                { key: 'pane-verdict', className: `ep-detail-body ep-pane-from-${detailDir}` },
                finalText ? h(Markdown, { text: finalText }) : h('p', { className: 'ep-detail-empty' }, '还没有可展示的裁决正文。'),
                group.emptyConclusion ? h('p', { className: 'ep-verdict-warn' }, h(Icon, { name: 'alert', size: 12 }), '本轮未产出正式正文，以上为推理摘要兜底。') : null,
              )
            : detailTab === 'trail'
              ? h(
                  'div',
                  { key: 'pane-trail', className: `ep-detail-body ep-pane-from-${detailDir}` },
                  h(TargetChipTabs, {
                    items: trailItems,
                    value: selectedChild,
                    onChange: setSelectedChild,
                    ariaLabel: '选择专家轨迹',
                    className: 'ep-trail-targets',
                  }),
                  detailLoading === selectedChild && !selectedDetail
                    ? h(Skeleton, { lines: 4 })
                    : selectedDetailError
                      ? h(DetailError, { message: selectedDetailError, onRetry: () => loadDetail(selectedChild, true) })
                      : selectedDetail
                        ? h(
                            'div',
                            { key: selectedChild, className: 'ep-trail ep-content-in' },
                            selectedDetail.responseText ? h('div', { className: 'ep-trail-verdict' }, h('div', { className: 'ep-verdict-label' }, `${selectedExpert?.label || '专家'} 的结论`), h(Markdown, { text: selectedDetail.responseText })) : null,
                            selectedDetail.filesWritten?.length > 0
                              ? h('div', { className: 'ep-file-chips' }, h('span', null, '修改文件'), ...selectedDetail.filesWritten.slice(0, 8).map((file) => h('code', { key: file, title: file }, file.split('/').pop())))
                              : null,
                            Array.isArray(selectedDetail.timeline) && selectedDetail.timeline.length > 0
                              ? h(
                                  'div',
                                  { className: 'ep-timeline' },
                                  ...selectedDetail.timeline.slice(-40).map((item, index) =>
                                    h(
                                      'div',
                                      { key: `${item.seq}-${index}`, className: 'ep-timeline-item' },
                                      h('span', { className: 'ep-timeline-step' }, `S${item.step || '?'}`),
                                      h('code', { className: 'ep-timeline-tool' }, item.tool),
                                      h('span', { className: 'ep-timeline-sum' }, item.summary),
                                    ),
                                  ),
                                )
                              : h('p', { className: 'ep-detail-empty' }, '这次子会话没有记录到工具调用。'),
                          )
                        : h(Skeleton, { lines: 3 }),
                )
              : h(
                  'div',
                  { key: 'pane-packet', className: `ep-detail-body ep-pane-from-${detailDir}` },
                  detailLoading === selectedChild && !selectedDetail
                    ? h(Skeleton, { lines: 4 })
                    : selectedDetailError && !(selectedDetail?.promptText || group.promptText)
                      ? h(DetailError, { message: selectedDetailError, onRetry: () => loadDetail(selectedChild, true) })
                      : selectedDetail?.promptText || group.promptText
                        ? h(
                            'div',
                            { className: 'ep-packet-wrap ep-content-in' },
                            h(
                              'div',
                              { className: 'ep-verdict-head' },
                              h('span', { className: 'ep-verdict-label' }, '原始委派任务单'),
                              h(CopyButton, { text: selectedDetail?.promptText || group.promptText, label: '复制任务单', copiedLabel: '已复制', toast }),
                            ),
                            h('div', { className: 'ep-verdict-text ep-packet-text' }, selectedDetail?.promptText || group.promptText),
                          )
                        : h('p', { className: 'ep-detail-empty' }, '没有记录到原始任务单。'),
                ),
        ),
      ),
      h(
        'div',
        { className: 'ep-run-actions' },
        live
          ? h(ConfirmButton, {
              label: '提前收尾',
              confirmLabel: '停止剩余取证，并用已产出的证据汇总。',
              onConfirm: () => onStop(group.experts.find((expert) => expert.activity === 'running')?.childId, group.sessionId),
              busy: stopBusy,
              icon: 'stop',
              size: 'sm',
            })
          : experts.length > 0
            ? h(Button, {
                variant: 'ghost',
                size: 'sm',
                icon: 'message',
                ariaExpanded: followupOpen,
                onClick: () => setFollowupOpen((value) => !value),
                children: followupOpen ? '收起追问' : '追问',
              })
            : null,
        !live && finalText
          ? h(CopyButton, { text: finalText, label: group.tier === 'followup' ? '复制结论' : '复制指派单', copiedLabel: '已复制', variant: 'ghost', size: 'sm', toast })
          : null,
        !live && openSessionTarget
          ? h(Button, { variant: 'ghost', size: 'sm', icon: 'external', onClick: () => onOpen(openSessionTarget), children: openSessionLabel })
          : null,
        !live && !hasLive && (group.status === 'error' || group.status === 'interrupted')
          ? h(Button, { variant: 'secondary', size: 'sm', icon: 'refresh', onClick: () => onRetry(group.summary), children: '重新发起' })
          : null,
        h('span', { className: 'ep-run-actions-spacer' }),
        canInspect
          ? h(Button, {
              variant: 'ghost',
              size: 'sm',
              icon: 'chevron',
              iconClassName: `ep-chevron-rot${expanded ? ' ep-chevron-rot-open' : ''}`,
              ariaExpanded: expanded,
              onClick: () => {
                if (!expanded && !finalText) setDetailTab('trail');
                setExpanded((value) => !value);
              },
              children: expanded ? '收起详情' : finalText ? '查看详情与轨迹' : '查看轨迹',
            })
          : null,
      ),
      h(
        Collapse,
        { open: followupOpen, lazy: true },
        h(
          'div',
          { className: 'ep-followup-wrap' },
          h(FollowupComposer, {
            open: followupOpen,
            experts,
            target: followupTarget,
            onTarget: setFollowupTarget,
            text: followupText,
            onText: setFollowupText,
            onSend: sendFollowup,
            busy: followupBusy,
            error: followupError,
            onClose: () => {
              setFollowupOpen(false);
              setFollowupError('');
            },
          }),
        ),
      ),
    );
  },
  (prev, next) => {
    if (prev.live || next.live) return false;
    if (
      prev.hasLive !== next.hasLive ||
      prev.currentSessionId !== next.currentSessionId ||
      prev.stopBusy !== next.stopBusy ||
      prev.onOpen !== next.onOpen ||
      prev.onStop !== next.onStop ||
      prev.onFollowup !== next.onFollowup ||
      prev.onRetry !== next.onRetry
    ) {
      return false;
    }
    const a = prev.group;
    const b = next.group;
    if (
      a.runId !== b.runId ||
      a.status !== b.status ||
      a.tier !== b.tier ||
      a.single !== b.single ||
      a.sessionId !== b.sessionId ||
      a.sessionTitle !== b.sessionTitle ||
      a.startedAt !== b.startedAt ||
      a.steps !== b.steps ||
      a.tokens !== b.tokens ||
      a.durationMs !== b.durationMs ||
      a.failoverCount !== b.failoverCount ||
      a.finalChildId !== b.finalChildId ||
      a.finalRun?.expert !== b.finalRun?.expert ||
      a.finalText !== b.finalText ||
      a.promptText !== b.promptText ||
      a.summary !== b.summary ||
      a.emptyConclusion !== b.emptyConclusion
    ) {
      return false;
    }
    const aStages = Array.isArray(a.stages) ? a.stages : [];
    const bStages = Array.isArray(b.stages) ? b.stages : [];
    if (aStages.length !== bStages.length) return false;
    for (let i = 0; i < aStages.length; i += 1) {
      if (aStages[i].id !== bStages[i].id || aStages[i].state !== bStages[i].state || (aStages[i].experts?.length || 0) !== (bStages[i].experts?.length || 0)) {
        return false;
      }
    }
    const aExp = Array.isArray(a.experts) ? a.experts : [];
    const bExp = Array.isArray(b.experts) ? b.experts : [];
    if (aExp.length !== bExp.length) return false;
    for (let i = 0; i < aExp.length; i += 1) {
      if (aExp[i].childId !== bExp[i].childId || aExp[i].label !== bExp[i].label || aExp[i].activity !== bExp[i].activity || aExp[i].failover?.role !== bExp[i].failover?.role) {
        return false;
      }
    }
    return true;
  },
);
