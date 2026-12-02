import { React, h } from './react-shim.js';
import {
  BUDGET,
  PIPELINE_STAGES,
  UNSET_EXPERT,
  expertKey,
  hasRoster,
  resolveEffectiveRoles,
  routeOf,
  sameRoute,
} from '../../lib/contracts.js';
import { flattenHostModels, hostModelGroups } from './host.js';
import {
  Button,
  Collapse,
  Icon,
  IconButton,
  SaveStatusPill,
  Skeleton,
  Spinner,
  Switch,
  focusSafely,
  smoothScrollTo,
  useReducedMotion,
} from './ui-kit.js';

export function CatalogEmpty({ status, error, onReload, compact }) {
  const title =
    status === 'unavailable'
      ? '宿主没有提供模型目录'
      : status === 'error'
        ? '宿主模型目录读取失败'
        : '宿主还没有返回任何模型';
  const desc =
    status === 'unavailable'
      ? '需要宿主启用 @deepseek-ai/dsh-client-ui-model-selection。启用后这里会自动列出与新会话窗口同源的模型。'
      : status === 'error'
        ? error || '修好 DSH 的 provider 配置后，点「重新加载模型目录」。'
        : '先在 DSH 设置里配置 provider / 模型凭据，再回来点「重新加载模型目录」。';
  return h(
    'div',
    { className: `ep-catalog-empty${compact ? ' ep-catalog-empty-compact' : ''}` },
    h(Icon, { name: 'alert', size: 15 }),
    h('div', { className: 'ep-catalog-copy' }, h('strong', null, title), h('span', null, desc)),
    onReload ? h(Button, { variant: 'secondary', size: 'sm', icon: 'refresh', onClick: onReload, children: '重新加载模型目录' }) : null,
  );
}

export function EmptyRoster({ hostCatalog, onConfigure, onReload, arbiterEnabled = true, hasSwitchedTab = false }) {
  const modelCount = Array.isArray(hostCatalog.groups)
    ? hostCatalog.groups.reduce((acc, group) => acc + (Array.isArray(group.models) ? group.models.length : 0), 0)
    : 0;
  return h(
    'section',
    { className: `ep-empty-roster${hasSwitchedTab ? ' ep-view-from-left' : ' ep-rise'}` },
    h('div', { className: 'ep-empty-mark' }, h(Icon, { name: 'logo', size: 30 })),
    h('h2', { className: 'ep-empty-title' }, '先组一支能互相挑刺的队伍'),
    h(
      'p',
      { className: 'ep-empty-text' },
      '至少选 1 位取证专家。系统会自动编排 ',
      h('span', { className: 'ep-nowrap' }, '① 独立取证'),
      ' → ',
      h('span', { className: 'ep-nowrap' }, '② 交叉互审'),
      arbiterEnabled ? ' → ' : '（终裁已关闭）',
      arbiterEnabled ? h('span', { className: 'ep-nowrap' }, '③ 终裁定稿') : null,
      '。',
    ),
    h(
      'div',
      { className: 'ep-cold-steps', role: 'list' },
      ...PIPELINE_STAGES.map((stage, index) =>
        h(
          'div',
          { key: stage.id, className: `ep-cold-step${index === 0 ? ' ep-cold-step-active' : ''}`, role: 'listitem' },
          h('span', { className: 'ep-cold-index' }, String(stage.index)),
          h(
            'div',
            { className: 'ep-cold-copy' },
            h('strong', null, stage.title),
            h(
              'span',
              null,
              index === 0
                ? '选 2–3 位不同模型，盲区更少'
                : index === 1
                  ? '默认由第一位取证专家承担'
                  : arbiterEnabled
                    ? '终裁可在设置关闭，只跑前两轮'
                    : '已关闭，只跑前两轮',
            ),
          ),
        ),
      ),
    ),
    h(
      'div',
      { className: 'ep-empty-actions' },
      h(Button, { variant: 'primary', size: 'lg', icon: 'users', onClick: onConfigure, children: '选择专家阵容' }),
      hostCatalog.status === 'loading'
        ? h('span', { className: 'ep-empty-hint' }, h(Spinner, { size: 12 }), '正在读取宿主模型目录…')
        : hostCatalog.status === 'ready' && modelCount > 0
          ? h('span', { className: 'ep-empty-hint' }, h(Icon, { name: 'check', size: 12 }), `已发现 ${modelCount} 个可选模型`)
          : null,
    ),
    hostCatalog.status !== 'loading' && modelCount === 0
      ? h(CatalogEmpty, { status: hostCatalog.status, error: hostCatalog.error, onReload, compact: true })
      : null,
    h('p', { className: 'ep-empty-trust' }, h(Icon, { name: 'shield', size: 12 }), '仓库不预置任何模型；未配置时 /expert 与 @专家 都不会启动。'),
  );
}

function SectionHead({ index, title, desc, meta }) {
  return h(
    'div',
    { className: 'ep-section-head' },
    h('span', { className: 'ep-section-index' }, index),
    h('div', { className: 'ep-section-copy' }, h('h3', null, title), desc ? h('p', null, desc) : null),
    meta ? h('span', { className: 'ep-section-meta' }, meta) : null,
  );
}

function ModelRow({ model, selected, order, selectedCount, disabled, onToggle, onPromote }) {
  const [refused, setRefused] = React.useState(false);
  const timerRef = React.useRef(0);
  const rafRef = React.useRef(0);
  React.useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      clearTimeout(timerRef.current);
    },
    [],
  );

  const handleClick = () => {
    if (disabled) {
      setRefused(false);
      cancelAnimationFrame(rafRef.current);
      clearTimeout(timerRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setRefused(true);
        timerRef.current = setTimeout(() => setRefused(false), 360);
      });
      return;
    }
    onToggle(model);
  };

  const canPromote = selected && order > 0 && selectedCount > 1 && typeof onPromote === 'function';

  return h(
    'div',
    { className: `ep-roster-item${selected ? ' ep-roster-item-on' : ''}${disabled ? ' ep-roster-item-disabled' : ''}${refused ? ' ep-nudge' : ''}` },
    h(
      'button',
      {
        type: 'button',
        role: 'checkbox',
        'aria-checked': selected,
        'aria-disabled': disabled || undefined,
        className: 'ep-roster-row',
        onClick: handleClick,
        title: disabled ? '至少保留 1 位取证专家' : selected ? '点击移出取证阵容' : '点击加入取证阵容',
      },
      h('span', { className: 'ep-roster-check', 'aria-hidden': true }, h(Icon, { name: 'check', size: 12, className: 'ep-roster-check-icon' })),
      h(
        'span',
        { className: 'ep-roster-copy' },
        h('span', { className: 'ep-roster-name' }, model.label),
        h('span', { className: 'ep-roster-route' }, `${model.provider}/${model.model}`),
      ),
      selected
        ? h(
            'span',
            { className: 'ep-roster-tail' },
            disabled ? h('span', { className: `ep-roster-lock${refused ? ' ep-roster-lock-warn' : ''}` }, '至少保留 1 位') : null,
            h('span', { key: order, className: 'ep-roster-order ep-pop-in', title: '顺序决定默认互审/终裁与灾备优先级' }, `#${order + 1}`),
          )
        : null,
    ),
    canPromote
      ? h(IconButton, {
          icon: 'arrowUp',
          label: `将 ${model.label} 上移至 #${order}`,
          title: `上移至 #${order}（提升默认互审/终裁与灾备优先级）`,
          onClick: () => onPromote(model),
          size: 13,
          className: 'ep-roster-promote',
        })
      : null,
  );
}

function RosterSection({ cfg, hostCatalog, modelOptions, modelGroups, onSave, searchRef }) {
  const [query, setQuery] = React.useState('');
  const selectedKeys = React.useMemo(() => (cfg.panelists || []).map(expertKey).filter(Boolean), [cfg.panelists]);
  const selectedCount = selectedKeys.length;

  const staleModels = React.useMemo(
    () =>
      (cfg.panelists || [])
        .filter((expert) => expert.provider && expert.model && !modelOptions.some((model) => model.provider === expert.provider && model.model === expert.model))
        .map((expert) => ({ provider: expert.provider, model: expert.model, label: expert.label || expert.model })),
    [cfg.panelists, modelOptions],
  );

  const filteredGroups = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = (model) => !needle || `${model.label} ${model.provider}/${model.model}`.toLowerCase().includes(needle);
    const stale = staleModels.filter(matches);
    const groups = stale.length > 0 ? [{ id: '__stale', label: '当前配置（宿主目录里没有）', models: stale }] : [];
    if (!needle) return [...groups, ...modelGroups];
    return [
      ...groups,
      ...modelGroups
        .map((group) => ({ ...group, models: group.models.filter(matches) }))
        .filter((group) => group.models.length > 0),
    ];
  }, [modelGroups, query, staleModels]);

  const toggle = (model) => {
    const key = `${model.provider}/${model.model}`;
    const current = Array.isArray(cfg.panelists) ? [...cfg.panelists] : [];
    const index = current.findIndex((expert) => expertKey(expert) === key);
    if (index >= 0) {
      if (current.length <= 1) return;
      current.splice(index, 1);
    } else {
      current.push({ label: model.label, provider: model.provider, model: model.model });
    }
    onSave({ ...cfg, panelists: current });
  };

  const promote = (model) => {
    const key = `${model.provider}/${model.model}`;
    const current = Array.isArray(cfg.panelists) ? [...cfg.panelists] : [];
    const index = current.findIndex((expert) => expertKey(expert) === key);
    if (index <= 0) return;
    const [item] = current.splice(index, 1);
    current.splice(index - 1, 0, item);
    onSave({ ...cfg, panelists: current });
  };

  return h(
    'div',
    { className: 'ep-roster' },
    h(
      'div',
      { className: 'ep-roster-toolbar' },
      h('span', { className: 'ep-roster-count', 'aria-live': 'polite' }, `${selectedCount} 位取证 · 并行`),
      modelOptions.length > 6
        ? h(
            'label',
            { className: 'ep-search' },
            h(Icon, { name: 'search', size: 14 }),
            h('input', {
              ref: searchRef,
              type: 'search',
              value: query,
              placeholder: '搜索模型或 provider',
              onChange: (event) => setQuery(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
              },
              'aria-label': '搜索模型或 provider',
            }),
            h(IconButton, {
              icon: 'x',
              label: '清除搜索',
              onClick: () => {
                setQuery('');
                focusSafely(searchRef?.current);
              },
              size: 12,
              className: `ep-search-clear${query ? ' ep-search-clear-on' : ''}`,
              disabled: !query,
            }),
          )
        : null,
    ),
    hostCatalog.status === 'loading'
      ? h(Skeleton, { lines: 4 })
      : modelOptions.length === 0 && staleModels.length === 0
        ? h(CatalogEmpty, { status: hostCatalog.status, error: hostCatalog.error, onReload: hostCatalog.reload })
        : filteredGroups.length === 0
          ? h('div', { className: 'ep-roster-empty' }, '没有匹配的模型。')
          : h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'ep-roster-groups' },
                ...filteredGroups.map((group) =>
                  h(
                    'div',
                    { key: group.id, className: 'ep-roster-group' },
                    h('div', { className: 'ep-roster-provider' }, group.label),
                    ...group.models.map((model) => {
                      const key = `${model.provider}/${model.model}`;
                      const order = selectedKeys.indexOf(key);
                      const selected = order >= 0;
                      const disabled = selected && selectedCount <= 1;
                      return h(ModelRow, { key, model, selected, order, selectedCount, disabled, onToggle: toggle, onPromote: promote });
                    }),
                  ),
                ),
              ),
              modelOptions.length === 0
                ? h(CatalogEmpty, { status: hostCatalog.status, error: hostCatalog.error, onReload: hostCatalog.reload, compact: true })
                : null,
            ),
    h('p', { className: 'ep-roster-note' }, '未勾选的模型不参与独立取证；勾选多位时可点 ↑ 调整 #1 优先级。至少保留 1 位取证专家。'),
  );
}

function RolePicker({ title, desc, icon, expert, firstPanelist, modelOptions, modelGroups, onSave, allowAuto, auto, autoLabel, emptyLabel, disabled }) {
  const route = expertKey(expert);
  const isAuto = Boolean(allowAuto && (auto === true || (auto === undefined && firstPanelist && firstPanelist.provider && sameRoute(expert, firstPanelist))));
  const value = isAuto ? '' : route;
  const listed = modelOptions.some((model) => `${model.provider}/${model.model}` === route);
  const catalogEmpty = modelGroups.length === 0 && !route;
  const selectDisabled = Boolean(disabled || catalogEmpty);
  const efforts = React.useMemo(() => {
    const found = modelOptions.find((model) => `${model.provider}/${model.model}` === route);
    return found && found.reasoning && Array.isArray(found.reasoning.efforts) ? found.reasoning.efforts : [];
  }, [modelOptions, route]);

  const pick = (nextValue) => {
    if (nextValue === '') {
      if (allowAuto) onSave({ label: '', provider: '', model: '' });
      else onSave(null);
      return;
    }
    const found = modelOptions.find((model) => `${model.provider}/${model.model}` === nextValue);
    if (!found) return;
    onSave({
      label: found.label,
      provider: found.provider,
      model: found.model,
      ...(expert && expert.reasoningEffort && sameRoute(expert, found) ? { reasoningEffort: expert.reasoningEffort } : {}),
    });
  };

  const setEffort = (effort) => {
    if (!expert || !expert.provider || !expert.model) return;
    const next = { label: expert.label, provider: expert.provider, model: expert.model };
    if (effort) next.reasoningEffort = effort;
    onSave(next);
  };

  return h(
    'div',
    { className: `ep-role${selectDisabled ? ' ep-role-disabled' : ''}` },
    h(
      'div',
      { className: 'ep-role-head' },
      h('span', { className: 'ep-role-icon' }, h(Icon, { name: icon || 'users', size: 16 })),
      h('div', { className: 'ep-role-copy' }, h('span', { className: 'ep-role-title' }, title), desc ? h('span', { className: 'ep-role-desc' }, desc) : null),
    ),
    h(
      'div',
      { className: 'ep-role-controls' },
      h(
        'div',
        { className: 'ep-select-wrap ep-role-select' },
        h(
          'select',
          {
            className: 'ep-select',
            value,
            disabled: selectDisabled,
            'aria-label': title,
            onChange: (event) => pick(event.target.value),
          },
          catalogEmpty
            ? h('option', { value: '' }, '等待宿主提供模型目录…')
            : allowAuto
              ? h('option', { value: '' }, autoLabel || '跟随第一位取证专家')
              : h('option', { value: '' }, emptyLabel || '不指定'),
          route && !listed ? h('option', { value: route }, `${expert.label || route}（当前配置，宿主目录里没有）`) : null,
          ...modelGroups.map((group) =>
            h(
              'optgroup',
              { key: group.id, label: group.label },
              ...group.models.map((model) => h('option', { key: `${model.provider}/${model.model}`, value: `${model.provider}/${model.model}` }, model.label)),
            ),
          ),
        ),
        h(Icon, { name: 'chevron', size: 14, className: 'ep-select-chevron' }),
      ),
      !isAuto && (efforts.length > 0 || (expert && expert.reasoningEffort))
        ? h(
            'div',
            { className: 'ep-select-wrap ep-role-effort' },
            h(
              'select',
              {
                className: 'ep-select ep-select-sm',
                value: expert?.reasoningEffort || '',
                disabled: selectDisabled,
                'aria-label': `${title}推理档位`,
                onChange: (event) => setEffort(event.target.value || undefined),
              },
              h('option', { value: '' }, '推理：默认'),
              ...efforts.map((effort) => {
                const eid = typeof effort === 'object' && effort !== null ? effort.id : effort;
                const ename = typeof effort === 'object' && effort !== null && effort.name ? String(effort.name) : String(eid);
                return h('option', { key: String(eid), value: String(eid) }, `推理：${ename}`);
              }),
              expert?.reasoningEffort &&
                !efforts.some((effort) => (typeof effort === 'object' && effort !== null ? effort.id : effort) === expert.reasoningEffort)
                ? h('option', { value: expert.reasoningEffort }, `推理：${expert.reasoningEffort}（当前值）`)
                : null,
            ),
            h(Icon, { name: 'chevron', size: 13, className: 'ep-select-chevron' }),
          )
        : null,
    ),
    h(
      'p',
      { className: 'ep-role-hint' },
      isAuto && firstPanelist
        ? `当前自动使用：${firstPanelist.label}（${routeOf(firstPanelist, '未配置')}）`
        : isAuto
          ? '还没有取证阵容；先在 ① 里选至少 1 位。'
          : route
            ? `当前：${routeOf(expert, '未配置')}`
            : allowAuto
              ? '还没有取证阵容；先在 ① 里选至少 1 位。'
              : '不指定时，指派单会写「当前会话模型」。',
    ),
  );
}

function BudgetControl({ cfg, onSave }) {
  const steps = cfg.maxStepsPerExpert || BUDGET.DEFAULT_STEPS;
  const timeout = cfg.expertTimeoutSeconds || BUDGET.DEFAULT_TIMEOUT_S;
  const stepChoices = BUDGET.STEP_PRESETS.includes(steps) ? BUDGET.STEP_PRESETS : [...BUDGET.STEP_PRESETS, steps].sort((a, b) => a - b);
  const timeChoices = BUDGET.TIMEOUT_PRESETS_S.includes(timeout) ? BUDGET.TIMEOUT_PRESETS_S : [...BUDGET.TIMEOUT_PRESETS_S, timeout].sort((a, b) => a - b);
  const nudgePct = `${Math.round(BUDGET.NUDGE_RATIO * 100)}%`;
  const lockPct = `${Math.round(BUDGET.TIME_LOCK_RATIO * 100)}%`;

  return h(
    'div',
    { className: 'ep-budget' },
    h(
      'div',
      { className: 'ep-budget-item' },
      h('div', { className: 'ep-budget-title' }, `单次专家步数预算 · 当前 ${steps} 步`),
      h(
        'div',
        { className: 'ep-chips' },
        ...stepChoices.map((value) =>
          h(
            'button',
            {
              key: value,
              type: 'button',
              className: `ep-chip${steps === value ? ' ep-chip-on' : ''}`,
              onClick: () => onSave({ ...cfg, maxStepsPerExpert: value }),
              'aria-pressed': steps === value,
            },
            `${value} 步`,
          ),
        ),
      ),
      h(
        'div',
        { className: 'ep-budget-preview' },
        h(
          'div',
          { className: 'ep-budget-bar' },
          h('span', { className: 'ep-budget-marker', style: { left: nudgePct }, title: `${nudgePct} 开始提示收口` }),
          h('span', { className: 'ep-budget-marker ep-budget-marker-lock', style: { left: '100%' }, title: '100% 锁定工具' }),
        ),
        h('div', { className: 'ep-budget-legend' }, h('span', null, '0'), h('span', { className: 'ep-budget-legend-nudge' }, `${nudgePct} 提示收口`), h('span', { className: 'ep-budget-legend-lock' }, '100% 锁工具')),
      ),
      h('p', { className: 'ep-budget-hint' }, `达到 ${nudgePct} 时注入收口提示；达到 100% 时锁定取证类工具，只允许输出结论。`),
    ),
    h(
      'div',
      { className: 'ep-budget-item' },
      h('div', { className: 'ep-budget-title' }, `单次有效工时上限 · 当前 ${Math.round(timeout / 60)} 分钟`),
      h(
        'div',
        { className: 'ep-chips' },
        ...timeChoices.map((value) =>
          h(
            'button',
            {
              key: value,
              type: 'button',
              className: `ep-chip${timeout === value ? ' ep-chip-on' : ''}`,
              onClick: () => onSave({ ...cfg, expertTimeoutSeconds: value }),
              'aria-pressed': timeout === value,
            },
            `${Math.round(value / 60)} 分钟`,
          ),
        ),
      ),
      h(
        'div',
        { className: 'ep-budget-preview' },
        h(
          'div',
          { className: 'ep-budget-bar ep-budget-bar-time' },
          h('span', { className: 'ep-budget-marker ep-budget-marker-lock', style: { left: lockPct }, title: `有效工时 ${lockPct} 锁定工具` }),
        ),
        h('div', { className: 'ep-budget-legend' }, h('span', null, '0'), h('span', { className: 'ep-budget-legend-lock' }, `${lockPct} 锁工具`), h('span', null, '100%')),
      ),
      h('p', { className: 'ep-budget-hint' }, `有效工时不含工具执行等待；达到 ${lockPct} 时置位收口锁，强制专家先输出结论。`),
    ),
  );
}

function PipelinePreview({ cfg, onJump }) {
  const { panelists, firstPanelist, reviewer, finalExpert } = resolveEffectiveRoles(cfg);
  const items = [
    { id: 'draft', title: '独立取证', value: `${panelists.length} 位 · ${firstPanelist ? `${firstPanelist.label}${panelists.length > 1 ? ' 等' : ''}` : '未配置'}` },
    { id: 'review', title: '交叉互审', value: reviewer ? reviewer.label : '跟随第一位取证专家' },
    { id: 'arbiter', title: '终裁定稿', value: cfg.enableArbiter === false ? '已关闭' : finalExpert ? finalExpert.label : '跟随第一位取证专家', off: cfg.enableArbiter === false },
  ];
  return h(
    'div',
    { className: 'ep-pipe' },
    ...items.map((item, index) =>
      h(
        'button',
        { key: item.id, type: 'button', className: `ep-pipe-item${item.off ? ' ep-pipe-item-off' : ''}`, onClick: () => onJump(item.id) },
        h('span', { className: 'ep-pipe-index' }, String(index + 1)),
        h('span', { className: 'ep-pipe-copy' }, h('strong', null, item.title), h('span', null, item.value)),
      ),
    ),
  );
}

export function SettingsView({ cfg, hostCatalog, onSave, saveState, onRetrySave, focusSection }) {
  const modelOptions = React.useMemo(() => flattenHostModels(hostCatalog.groups), [hostCatalog.groups]);
  const modelGroups = React.useMemo(() => hostModelGroups(hostCatalog.groups), [hostCatalog.groups]);
  const searchRef = React.useRef(null);
  const flashTimerRef = React.useRef(0);
  const flashRafRef = React.useRef(0);
  const [flashSection, setFlashSection] = React.useState('');
  const { firstPanelist, finalAuto, reviewerAuto, finalExpert, reviewer, workerModel } = resolveEffectiveRoles(cfg);
  const reduced = useReducedMotion();

  React.useEffect(
    () => () => {
      cancelAnimationFrame(flashRafRef.current);
      clearTimeout(flashTimerRef.current);
    },
    [],
  );

  const jump = React.useCallback(
    (id) => {
      const target = document.getElementById(`ep-section-${id}`);
      if (!target) return;
      smoothScrollTo(target, reduced, 'start');
      setFlashSection('');
      cancelAnimationFrame(flashRafRef.current);
      clearTimeout(flashTimerRef.current);
      flashRafRef.current = requestAnimationFrame(() => {
        setFlashSection(id);
        flashTimerRef.current = setTimeout(() => setFlashSection(''), 420);
      });
    },
    [reduced],
  );

  React.useEffect(() => {
    if (focusSection !== 'draft') return undefined;
    const timer = setTimeout(() => {
      jump('draft');
      focusSafely(searchRef.current);
    }, 80);
    return () => clearTimeout(timer);
  }, [focusSection, jump]);

  return h(
    'section',
    { className: 'ep-settings ep-view-from-right' },
    h(
      'header',
      { className: 'ep-settings-head' },
      h('div', null, h('h2', null, '设置'), h('p', null, hasRoster(cfg) ? '调整自动同步到宿主，下一轮评审立即生效。' : '至少选 1 位取证专家；未配置前不会启动任何模型。')),
      h(SaveStatusPill, { state: saveState, onRetry: onRetrySave }),
    ),
    h(PipelinePreview, { cfg, onJump: jump }),
    h(
      'section',
      { className: `ep-settings-section${flashSection === 'draft' ? ' ep-section-flash' : ''}`, id: 'ep-section-draft' },
      h(SectionHead, {
        index: '①',
        title: '取证阵容',
        desc: '并行独立取证，只读；数量等于并行数。顺序决定默认互审/终裁与灾备优先级。',
        meta: '必填',
      }),
      h(RosterSection, { cfg, hostCatalog, modelOptions, modelGroups, onSave, searchRef }),
    ),
    h(
      'section',
      { className: `ep-settings-section${flashSection === 'review' ? ' ep-section-flash' : ''}`, id: 'ep-section-review' },
      h(SectionHead, { index: '②', title: '交叉互审', desc: '固定开启。互审官逐条核对证据、推翻错误结论，收敛出唯一执行方案。' }),
      h(RolePicker, {
        title: '互审官',
        desc: '只读 · 单轮 · 严格防卡死',
        icon: 'eye',
        expert: reviewer || UNSET_EXPERT,
        firstPanelist,
        modelOptions,
        modelGroups,
        onSave: (next) => onSave({ ...cfg, reviewerAuto: !next || !next.provider || !next.model, reviewer: next || { label: '', provider: '', model: '' } }),
        allowAuto: true,
        auto: reviewerAuto,
        autoLabel: firstPanelist ? `跟随第一位取证专家（${firstPanelist.label}）` : '跟随第一位取证专家',
      }),
    ),
    h(
      'section',
      { className: `ep-settings-section${flashSection === 'arbiter' ? ' ep-section-flash' : ''}`, id: 'ep-section-arbiter' },
      h(SectionHead, { index: '③', title: '终裁定稿', desc: '终裁专家最终把关，并下发《裁决与后续工作部署指派单》。' }),
      h(Switch, {
        checked: cfg.enableArbiter !== false,
        onChange: (checked) => onSave({ ...cfg, enableArbiter: checked }),
        label: '启用终裁专家',
        description: cfg.enableArbiter !== false ? '互审收敛后，再由终裁专家定稿' : '关闭后，互审结果直接作为最终指派单',
      }),
      h(
        Collapse,
        { open: cfg.enableArbiter !== false },
        h(RolePicker, {
          title: '终裁专家',
          desc: '可写 · 步数与有效工时双熔断',
          icon: 'gavel',
          expert: finalExpert || UNSET_EXPERT,
          firstPanelist,
          modelOptions,
          modelGroups,
          onSave: (next) => onSave({ ...cfg, finalAuto: !next || !next.provider || !next.model, finalExpert: next || { label: '', provider: '', model: '' } }),
          allowAuto: true,
          auto: finalAuto,
          autoLabel: firstPanelist ? `跟随第一位取证专家（${firstPanelist.label}）` : '跟随第一位取证专家',
        }),
      ),
      h(
        Collapse,
        { open: cfg.enableArbiter === false },
        h('p', { className: 'ep-inline-note' }, h(Icon, { name: 'check', size: 13 }), '终裁已关闭：流程只跑 ① 独立取证 → ② 交叉互审，更快更省。'),
      ),
    ),
    h(
      'section',
      { className: 'ep-settings-section', id: 'ep-section-worker' },
      h(SectionHead, { index: '·', title: '日常主力（可选）', desc: '指派单的回交目标；不改变流水线执行。' }),
      h(RolePicker, {
        title: '日常主力模型',
        desc: '仅用于指派单抬头与交接口径',
        icon: 'terminal',
        expert: workerModel || UNSET_EXPERT,
        firstPanelist,
        modelOptions,
        modelGroups,
        onSave: (next) => onSave({ ...cfg, workerModel: next }),
        allowAuto: false,
        emptyLabel: '不指定（使用当前会话模型）',
      }),
    ),
    h(
      'section',
      { className: 'ep-settings-section', id: 'ep-section-budget' },
      h(SectionHead, { index: '·', title: '门禁与收口', desc: '系统用硬性预算保证每次召唤都有结论，不会无限跑下去。' }),
      h(Switch, {
        checked: cfg.requireApproval !== false,
        onChange: (checked) => onSave({ ...cfg, requireApproval: checked }),
        label: '启动前人工确认',
        description: cfg.requireApproval !== false ? '主力模型主动申请时，弹一次极简确认卡；你手动 /expert 不弹' : '召唤即刻执行，零弹窗（更省事，也更容易误触）',
      }),
      h(BudgetControl, { cfg, onSave }),
    ),
    h(
      'footer',
      { className: 'ep-settings-foot' },
      h('span', null, h(Icon, { name: 'shield', size: 12 }), '未配置阵容时，/expert、@专家 与 consult_expert_panel 都不会启动任何模型。'),
    ),
  );
}
