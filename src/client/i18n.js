import { React, h } from './react-shim.js';

/**
 * DSH client locale namespace owned by this plugin.
 * DSH's `ctx.locale` registry requires both baseline dictionaries (`zh` and
 * `en`); keys are the Chinese source strings so a missing translation still
 * renders readable copy instead of a raw key.
 */
export const I18N_NS = 'expert-panel';

const EN = {
  'DSH 专家团': 'DSH Expert Panel',
  'DSH 专家团视图': 'DSH Expert Panel view',
  '本地阵容尚未同步到宿主': "The local roster hasn't synced to the host yet",
  '同步失败': 'Sync failed',
  '本地阵容尚未同步到宿主；可在设置页点「重试」。':
    "The local roster hasn't synced to the host yet. Use Retry on the Settings page.",
  '无法连接宿主': 'Cannot reach the host',
  '当前与宿主断连，恢复后即可发起评审。':
    'Disconnected from the host. You can start a review once the connection recovers.',
  '当前没有在线会话；先打开一个对话，或直接输入 @专家。':
    'No session is online. Open a conversation first, or type @Expert directly.',
  '已有评审在运行；先收尾或等它结束。':
    'A review is already running. Wrap it up or wait for it to finish.',
  '已发起评审': 'Review started',
  '未能发起评审': 'Could not start the review',
  '当前会话不在线，无法从面板追问。':
    "The current session is offline; you can't follow up from the panel.",
  '已发送追问': 'Follow-up sent',
  '追问未发送': 'Follow-up not sent',
  '已发送收尾信号；专家会汇总现有证据并释放主会话。':
    'Wrap-up signal sent. Experts will summarize the evidence they have and release the main session.',
  '收尾请求失败': 'Wrap-up request failed',
  '已发送全部收尾信号。': 'Wrap-up signal sent to all experts.',
  '全部收尾失败': 'Could not wrap up all experts',
  '未连接到 DSH 宿主；恢复后会自动刷新阵容与评审进度。':
    'Not connected to the DSH host. The roster and review progress refresh automatically when it recovers.',
  '先选至少 1 位取证专家；系统不会预置任何模型。':
    'Select at least one evidence expert first; the system presets no models.',
  '{count} 个评审批次进行中 · 步数与有效工时收口保护已开启':
    '{count} review batch(es) running · step and active-work wrap-up guards are on',
  '① 独立取证 → ② 交叉互审 → ③ 终裁定稿':
    '① Independent evidence → ② Cross-review → ③ Arbiter verdict',
  '① 独立取证 → ② 交叉互审（终裁已关闭）':
    '① Independent evidence → ② Cross-review (arbiter off)',
  '本会话': 'This session',
  '全部': 'All',
  '运行': 'Runs',
  '设置': 'Settings',
  '暂无在线会话；先打开一个对话，或在对话里直接输入 @专家。':
    'No session is online. Open a conversation, or type @Expert directly in the chat.',
  '评审记录范围': 'Review history scope',
  '历史记录': 'History',
  '运行中的批次不计入历史': 'Running batches are not counted in history',
  '显示更早的 {count} 条（剩余 {remaining} 条）':
    'Show {count} earlier (remaining: {remaining})',

  '宿主没有提供模型目录': 'The host did not provide a model catalog',
  '宿主模型目录读取失败': 'Could not read the host model catalog',
  '宿主还没有返回任何模型': 'The host has not returned any models yet',
  '需要宿主启用 @deepseek-ai/dsh-client-ui-model-selection。启用后这里会自动列出与新会话窗口同源的模型。':
    'Enable @deepseek-ai/dsh-client-ui-model-selection on the host. This list will then mirror the new-session model picker.',
  '修好 DSH 的 provider 配置后，点「重新加载模型目录」。':
    'Fix the DSH provider configuration, then choose Reload model catalog.',
  '先在 DSH 设置里配置 provider / 模型凭据，再回来点「重新加载模型目录」。':
    'Configure provider/model credentials in DSH Settings first, then come back and choose Reload model catalog.',
  '重新加载模型目录': 'Reload model catalog',
  '先组一支能互相挑刺的队伍': 'Build a team that challenges each other',
  '至少选 1 位取证专家。系统会自动编排 ':
    'Select at least one evidence expert. The system will orchestrate ',
  '① 独立取证': '① Independent evidence',
  '② 交叉互审': '② Cross-review',
  '（终裁已关闭）': ' (arbiter off)',
  '③ 终裁定稿': '③ Arbiter verdict',
  '选 2–3 位不同模型，盲区更少': 'Pick 2–3 different models to shrink blind spots',
  '默认由第一位取证专家承担': 'The first evidence expert handles this by default',
  '终裁可在设置关闭，只跑前两轮':
    'You can turn the arbiter off in Settings and run only the first two stages',
  '已关闭，只跑前两轮': 'Off; only the first two stages run',
  '选择专家阵容': 'Choose expert roster',
  '正在读取宿主模型目录…': 'Reading the host model catalog…',
  '已发现 {count} 个可选模型': 'Found {count} selectable models',
  '仓库不预置任何模型；未配置时 /expert 与 @专家 都不会启动。':
    'The repository presets no models; without a roster, /expert and @Expert start nothing.',
  '至少保留 1 位取证专家': 'Keep at least one evidence expert',
  '点击移出取证阵容': 'Click to remove from the evidence roster',
  '点击加入取证阵容': 'Click to add to the evidence roster',
  '至少保留 1 位': 'Keep at least one',
  '顺序决定默认互审/终裁与灾备优先级':
    'Order sets the default reviewer/arbiter and failover priority',
  '将 {label} 上移至 #{order}': 'Move {label} up to #{order}',
  '上移至 #{order}（提升默认互审/终裁与灾备优先级）':
    'Move up to #{order} (raises default reviewer/arbiter and failover priority)',
  '当前配置（宿主目录里没有）': 'Current configuration (missing from the host catalog)',
  '{count} 位取证 · 并行': '{count} evidence expert(s) · parallel',
  '搜索模型或 provider': 'Search models or providers',
  '清除搜索': 'Clear search',
  '没有匹配的模型。': 'No matching models.',
  '未勾选的模型不参与独立取证；勾选多位时可点 ↑ 调整 #1 优先级。至少保留 1 位取证专家。':
    'Unchecked models do not join evidence gathering. With several selected, use ↑ to change #1 priority. Keep at least one evidence expert.',
  '等待宿主提供模型目录…': 'Waiting for the host model catalog…',
  '跟随第一位取证专家': 'Follow the first evidence expert',
  '不指定': 'Not specified',
  '{label}（当前配置，宿主目录里没有）':
    '{label} (current configuration, missing from the host catalog)',
  '{title}推理档位': '{title} reasoning effort',
  '推理：默认': 'Effort: default',
  '推理：{name}': 'Effort: {name}',
  '推理：{effort}（当前值）': 'Effort: {effort} (current value)',
  '当前自动使用：{label}（{route}）': 'Currently automatic: {label} ({route})',
  '还没有取证阵容；先在 ① 里选至少 1 位。':
    'No evidence roster yet; select at least one model in ①.',
  '当前：{route}': 'Current: {route}',
  '不指定时，指派单会写「当前会话模型」。':
    'When unspecified, the dispatch says “current session model”.',
  '单次专家步数预算 · 当前 {steps} 步': 'Per-expert step budget · currently {steps} steps',
  '{value} 步': '{value} steps',
  '{percent}% 开始提示收口': '{percent}% wrap-up nudge',
  '100% 锁定工具': '100% tool lock',
  '{percent}% 提示收口': '{percent}% wrap-up nudge',
  '100% 锁工具': '100% tool lock',
  '达到 {percent}% 时注入收口提示；达到 100% 时锁定取证类工具，只允许输出结论。':
    'At {percent}% a wrap-up nudge is injected; at 100% evidence tools lock and only the conclusion can be written.',
  '单次有效工时上限 · 当前 {minutes} 分钟': 'Per-expert active-work limit · currently {minutes} min',
  '{minutes} 分钟': '{minutes} min',
  '有效工时 {percent}% 锁定工具': 'Active work {percent}% tool lock',
  '{percent}% 锁工具': '{percent}% tool lock',
  '有效工时不含工具执行等待；达到 {percent}% 时置位收口锁，强制专家先输出结论。':
    'Active work excludes tool wait time; at {percent}% the wrap-up lock forces experts to write a conclusion first.',
  '。': '.',
  '独立取证': 'Independent evidence',
  '取证': 'Evidence',
  '进行中': 'Running',
  '已完成': 'Completed',
  '完成': 'Done',
  '部分完成': 'Partially complete',
  '超时收口': 'Timed out',
  '步数收口': 'Step limit',
  '上限收口': 'Token limit',
  '等待': 'Waiting',
  '多位专家并行只读核查代码与证据':
    'Several experts inspect code and evidence in parallel, read-only',
  '挑刺、推翻错误假设并收敛方案':
    'Challenge claims, overturn wrong assumptions, and converge on a plan',
  '输出可直接执行的《裁决与后续工作部署指派单》':
    'Issue an executable verdict and work dispatch',
  '{count} 位 · {first}{etc}': '{count} expert(s) · {first}{etc}',
  ' 等': ' et al.',
  '未配置': 'Not configured',
  '交叉互审': 'Cross-review',
  '终裁定稿': 'Arbiter verdict',
  '已关闭': 'Off',
  '调整自动同步到宿主，下一轮评审立即生效。':
    'Changes sync to the host automatically and apply to the next review.',
  '至少选 1 位取证专家；未配置前不会启动任何模型。':
    'Select at least one evidence expert; no model starts before that.',
  '取证阵容': 'Evidence roster',
  '并行独立取证，只读；数量等于并行数。顺序决定默认互审/终裁与灾备优先级。':
    'Parallel independent evidence, read-only; the count equals the parallel width. Order sets the default reviewer/arbiter and failover priority.',
  '必填': 'Required',
  '固定开启。互审官逐条核对证据、推翻错误结论，收敛出唯一执行方案。':
    'Always on. The reviewer checks every claim, overturns wrong conclusions, and converges on one plan.',
  '互审官': 'Reviewer',
  '只读 · 单轮 · 严格防卡死': 'Read-only · one round · hang-proof',
  '跟随第一位取证专家（{label}）': 'Follow the first evidence expert ({label})',
  '终裁专家最终把关，并下发《裁决与后续工作部署指派单》。':
    'The arbiter makes the final call and issues the verdict and work dispatch.',
  '启用终裁专家': 'Enable arbiter',
  '互审收敛后，再由终裁专家定稿': 'After cross-review converges, the arbiter finalizes',
  '关闭后，互审结果直接作为最终指派单':
    'When off, the cross-review result becomes the final dispatch',
  '终裁专家': 'Arbiter',
  '可写 · 步数与有效工时双熔断': 'Can write · step and active-work circuit breakers',
  '终裁已关闭：流程只跑 ① 独立取证 → ② 交叉互审，更快更省。':
    'Arbiter off: only ① independent evidence → ② cross-review run; faster and cheaper.',
  '日常主力（可选）': 'Daily main model (optional)',
  '指派单的回交目标；不改变流水线执行。':
    'Hand-back target for the dispatch; does not change pipeline execution.',
  '日常主力模型': 'Daily main model',
  '仅用于指派单抬头与交接口径': 'Only used in the dispatch header and hand-off wording',
  '不指定（使用当前会话模型）': 'Not specified (use the current session model)',
  '门禁与收口': 'Approval & wrap-up',
  '系统用硬性预算保证每次召唤都有结论，不会无限跑下去。':
    'Hard budgets guarantee every summon reaches a conclusion instead of running forever.',
  '启动前人工确认': 'Ask for approval before starting',
  '主力模型主动申请时，弹一次极简确认卡；你手动 /expert 不弹':
    'When the main model requests the panel, show one minimal confirmation card; manual /expert does not prompt',
  '召唤即刻执行，零弹窗（更省事，也更容易误触）':
    'Run immediately with no prompt (fewer clicks, easier to trigger by accident)',
  '未配置阵容时，/expert、@专家 与 consult_expert_panel 都不会启动任何模型。':
    'Without a roster, /expert, @Expert, and consult_expert_panel start no models.',

  ' · {count} 位': ' · {count} expert(s)',
  '{label} 等 {count} 位': '{label} et al. ({count})',
  '专家': 'Expert',
  ' · {count} 灾备': ' · {count} failover(s)',
  ' · 只跑前两轮': ' · first two stages only',
  '当前会话还没有评审记录': 'No reviews in this session yet',
  '还没有评审记录': 'No reviews yet',
  '在上方输入问题即可开始，或在对话里直接说「@专家 帮我看看」。':
    'Type a question above to start, or say “@Expert take a look” in the chat.',
  '遇到复杂排障或方案分歧时，随时在上方发起；结论会自动沉淀在这里。':
    'Start one above whenever debugging gets complex or a plan is disputed; conclusions land here automatically.',
  '查看全部 {count} 条记录': 'View all {count} records',
  '概览': 'Overview',
  ' 次评审': ' review(s)',
  ' 步': ' steps',
  ' 次灾备': ' failovers',
  '发起一次多轮评审': 'Start a multi-round review',
  '打开设置调整阵容': 'Open Settings to adjust the roster',
  '① {count} 位取证': '① {count} evidence',
  '② {label}': '② {label}',
  '③ {label}': '③ {label}',
  '终裁已关闭': 'Arbiter off',
  '描述卡点、报错或方案分歧；也可以在对话里直接说「@专家 帮我看看」…':
    'Describe the blocker, error, or disputed plan; you can also say “@Expert take a look” in the chat…',
  '描述要评审的问题': 'Describe the problem to review',
  '@专家 ': '@Expert ',
  '复制 @专家': 'Copy @Expert',
  '已复制': 'Copied',
  '已复制「@专家 」，粘贴到对话输入框即可。':
    'Copied “@Expert ”; paste it into the chat input.',
  '发起中…': 'Starting…',
  '发起评审': 'Start review',
  'Enter 发起至「{title}」· Shift+Enter 换行 · 含步数与有效工时收口保护':
    'Enter to start in “{title}” · Shift+Enter for a new line · step and active-work wrap-up guards on',
  'Enter 发起 · Shift+Enter 换行 · 全程有步数与有效工时收口保护':
    'Enter to start · Shift+Enter for a new line · step and active-work wrap-up guards throughout',
  '目标会话': 'Target session',
  '选择发起评审的目标会话': 'Choose the target session for the review',
  '准备中': 'Preparing',
  '评审进行中 · {count} 个批次': 'Review in progress · {count} batch(es)',
  '{stage} · 已运行 {duration} · 预算与收口保护已开启':
    '{stage} · running for {duration} · budgets and wrap-up guards on',
  '查看进度': 'View progress',
  '全部收尾': 'Wrap up all',
  '停止所有运行中的专家，已产出的证据会保留并汇总。':
    'Stop all running experts; evidence already produced is kept and summarized.',
  '原路由 {from} 首步无输出（{reason}），已自动切换至 {to}':
    'Original route {from} produced no output on its first step ({reason}); switched automatically to {to}',
  '失败': 'Failed',
  '已收尾': 'Wrapped up',
  '已完成': 'Completed',
  '路由灾备': 'Route failover',
  '接替 {route}': 'Takes over from {route}',
  '原路由失败': 'Original route failed',
  '→ {route} 接替': '→ {route} takes over',
  '收尾中：{tool}': 'Wrapping up: {tool}',
  '正在收口': 'Wrapping up',
  '推理中': 'Reasoning',
  '步数': 'Steps',
  '{value} / {max} 步': '{value} / {max} steps',
  '60% 提示收口 · 100% 锁定工具': '60% wrap-up nudge · 100% tool lock',
  '有效工时': 'Active work',
  '70% 锁工具': '70% tool lock',
  '有效工时不含工具等待 · 70% 锁定工具':
    'Active work excludes tool wait · 70% tool lock',
  '步数已达上限，正在收口': 'Step budget reached; wrapping up',
  '有效工时已达 70%，正在收口': 'Active work reached 70%; wrapping up',
  '{steps} 步': '{steps} steps',
  '打开 {label} 子会话': 'Open {label} child session',
  '原路由 {label} 首步无输出（{reason}）':
    'Original route {label} produced no output on its first step ({reason})',
  '查看原路由轨迹': 'View original route trail',
  '选择追问对象': 'Choose follow-up target',
  '向 {label} 补充约束或追问（Enter 发送，Esc 取消）':
    'Add constraints or follow up with {label} (Enter to send, Esc to cancel)',
  '补充约束或追问本次评审（Enter 发送，Esc 取消）':
    'Add constraints or follow up on this review (Enter to send, Esc to cancel)',
  '输入追问内容': 'Enter follow-up text',
  '发送中…': 'Sending…',
  '发送追问': 'Send follow-up',
  '取消': 'Cancel',
  '裁决': 'Verdict',
  '轨迹': 'Trail',
  '任务单': 'Dispatch',
  '重试': 'Retry',
  '多轮追问': 'Multi-round follow-up',
  '多轮评审': 'Multi-round review',
  '评审进行中 · {stage}': 'Review in progress · {stage}',
  '评审中断': 'Review interrupted',
  '评审已收尾': 'Review wrapped up',
  '评审完成 · 部分专家失败': 'Review complete · some experts failed',
  '追问完成': 'Follow-up complete',
  '评审完成': 'Review complete',
  '刚刚': 'Just now',
  '{count} 步': '{count} steps',
  '{count} 次灾备': '{count} failover(s)',
  '无法读取子会话轨迹': 'Could not read the child session trail',
  '发送失败，内容已保留；可重试或打开子会话继续。':
    'Send failed; your text is preserved. Retry or open the child session to continue.',
  '{done}/{total} 位已产出结论{failed}':
    '{done}/{total} expert(s) produced conclusions{failed}',
  '，{count} 位失败': ', {count} failed',
  '，其余未完成': ', the rest did not finish',
  '；{stage}基于现有材料完成。': '; {stage} completed from the available material.',
  '终裁': 'arbiter',
  '汇总': 'summary',
  '打开 {label} 会话': 'Open {label} session',
  '打开{stage}会话': 'Open {stage} session',
  '{count} 位专家': '{count} expert(s)',
  '所属主会话：{title}': 'Parent session: {title}',
  '其他会话': 'Other session',
  '追问结论': 'Follow-up conclusion',
  '裁决与指派单': 'Verdict & dispatch',
  '展开完整指派单': 'Expand full dispatch',
  '本轮未产出正式正文，以上为推理摘要兜底。':
    'No formal prose was produced this round; the reasoning summary above is the fallback.',
  '评审中断，未生成指派单；可查看轨迹排查原因。':
    'Review interrupted; no dispatch was generated. Check the trail for the cause.',
  '本次评审还没有可展示的正文。': 'This review has no displayable prose yet.',
  '有专家已收尾但未产出正式正文，已保留推理摘要。':
    'An expert wrapped up without formal prose; the reasoning summary is preserved.',
  '评审详情': 'Review details',
  '还没有可展示的裁决正文。': 'No verdict prose to display yet.',
  '选择专家轨迹': 'Choose an expert trail',
  '{label} 的结论': "{label}'s conclusion",
  '修改文件': 'Modified files',
  '这次子会话没有记录到工具调用。': 'This child session recorded no tool calls.',
  '原始委派任务单': 'Original delegation prompt',
  '复制任务单': 'Copy dispatch',
  '没有记录到原始任务单。': 'No original dispatch was recorded.',
  '提前收尾': 'Wrap up early',
  '停止剩余取证，并用已产出的证据汇总。':
    'Stop the remaining evidence work and summarize what has been produced.',
  '收起追问': 'Hide follow-up',
  '追问': 'Follow up',
  '复制结论': 'Copy conclusion',
  '复制指派单': 'Copy dispatch',
  '重新发起': 'Start again',
  '收起详情': 'Hide details',
  '查看详情与轨迹': 'View details & trail',
  '查看轨迹': 'View trail',

  '{count} 分钟前': '{count} min ago',
  '今天 {time}': 'Today {time}',
  '复制': 'Copy',
  '复制失败，请手动选择文本': 'Copy failed; select the text manually',
  '确认收尾': 'Confirm wrap-up',
  '收尾中…': 'Wrapping up…',
  '确认': 'Confirm',
  '改动自动保存': 'Changes save automatically',
  '正在同步…': 'Syncing…',
  '已同步{time}': 'Synced{time}',
  '关闭提示': 'Dismiss',
  '未连接到 DSH 宿主': 'Not connected to the DSH host',
  '暂时无法读取评审进度或同步设置，请确认宿主服务运行中。':
    "Can't read review progress or sync settings right now. Make sure the host service is running.",
  '重新连接': 'Reconnect',
  '无法读取阵容与评审进度。连接恢复后会自动刷新；已保存的本地阵容不会丢失。':
    "Can't read the roster or review progress. They refresh automatically when the connection recovers; your saved local roster is not lost.",
  '已锁工具': 'Tools locked',
  '已触发收口锁': 'Wrap-up lock engaged',

  '请求超时，请稍后重试': 'Request timed out; try again shortly',
  '互审': 'Review',
  '历史会话': 'Past session',
};

/** Chinese dictionary is the key-set source of truth (identity values). */
export const ZH = Object.freeze(
  Object.fromEntries(Object.keys(EN).map((key) => [key, key])),
);
export const EN_DICT = Object.freeze(EN);

const I18nContext = React.createContext ? React.createContext(null) : null;

function formatTemplate(template, params) {
  const source = String(template ?? '');
  if (!params || typeof params !== 'object') return source;
  return source.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}

/** Build the translate function bound to this plugin's namespace. */
export function createTranslator(locale) {
  let bound = null;
  try {
    if (locale && typeof locale.bind === 'function') bound = locale.bind(I18N_NS);
  } catch {
    bound = null;
  }
  return (key, params) => {
    if (bound) {
      try {
        return bound(key, params);
      } catch {
        /* fall through to the local template */
      }
    }
    return formatTemplate(key, params);
  };
}

let defaultTranslator = (key, params) => formatTemplate(key, params);

export function setDefaultTranslator(translator) {
  defaultTranslator = typeof translator === 'function' ? translator : defaultTranslator;
}

/** Translate outside a React tree (errors created in host-facing helpers). */
export function translate(key, params) {
  return defaultTranslator(key, params);
}

/** Translate inside a slot-rendered tree; the provider carries the live `t`. */
export function useT() {
  const inherited = I18nContext && React.useContext ? React.useContext(I18nContext) : null;
  return inherited || defaultTranslator;
}

export function I18nProvider({ t, children }) {
  if (!I18nContext) return children;
  return h(I18nContext.Provider, { value: typeof t === 'function' ? t : defaultTranslator }, children);
}

/**
 * Register this plugin's dictionaries with DSH's locale service. The caller
 * owns the returned disposer through `ctx.effect`.
 */
export function registerI18n(ctx) {
  if (!ctx || !ctx.locale || typeof ctx.locale.register !== 'function') return () => {};
  return ctx.locale.register(I18N_NS, { zh: ZH, en: EN_DICT });
}
