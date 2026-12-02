(() => {
  // v2 ignores the old auto-detected preference so English stays the default.
  const STORAGE_KEY = "expert-panel-docs-lang" + "-v2";

  const EN = {
    "page.title": "DSH Expert Panel · Three-stage adversarial review for DeepSeek Harness",
    "meta.description":
      "When the main model is stuck, DSH Expert Panel runs a three-stage adversarial review under hard step and active-work budgets, and returns an executable work dispatch. Every model comes from DSH's own model catalog.",
    "meta.ogTitle": "DSH Expert Panel · Three-stage adversarial review",
    "meta.ogDescription":
      "Parallel evidence, mandatory cross-review, and an optional arbiter. Hard budgets force a conclusion; every model comes from DSH's own catalog.",
    "meta.ogLocale": "en_US",
    "a11y.skip": "Skip to content",
    "brand.name": "DSH Expert Panel",
    "nav.label": "Primary",
    "nav.pipeline": "Pipeline",
    "nav.contract": "Contract",
    "nav.models": "Models",
    "nav.install": "Install",
    "nav.reference": "Reference",
    "nav.develop": "Develop",
    "lang.label": "Language",
    "hero.eyebrow": "DeepSeek Harness plugin · 0.3.0",
    "hero.title": "Adversarial review.<br><span>A work order, not a chat.</span>",
    "hero.lead":
      "① Parallel evidence → ② Cross-review → ③ Arbiter verdict. <span class=\"nowrap\">Step and active-work budgets</span> force a conclusion; every model comes from DSH's own catalog.",
    "hero.install": "Install",
    "hero.github": "View on GitHub",
    "hero.fact1": "fixed stages",
    "hero.fact2": "wrap-up budgets",
    "hero.fact3": "max failover hops",
    "hero.fact4": "executable dispatch",
    "hero.shotAlt": "DSH Expert Panel run view",
    "hero.caption":
      "Run view: one review becomes one pipeline card, with stages, budgets, and failover visible at a glance.",
    "pipeline.kicker": "Three-stage pipeline",
    "pipeline.title": "A fixed adversarial pipeline, not a larger model pool",
    "pipeline.lead":
      "Every stage has explicit permissions and output. Cross-review cannot be skipped; the arbiter can be turned off to run only the first two stages.",
    "pipeline.tag1": "Read-only · parallel",
    "pipeline.c1title": "Parallel evidence",
    "pipeline.c1desc":
      "Each evidence expert inspects code and evidence independently, producing a line-referenced report without sharing intermediate conclusions.",
    "pipeline.tag2": "Read-only · mandatory",
    "pipeline.c2title": "Cross-review",
    "pipeline.c2desc":
      "The reviewer challenges every claim, overturns wrong conclusions, and converges on one plan. There is no bypass mode.",
    "pipeline.tag3": "May write · toggleable",
    "pipeline.c3title": "Arbiter verdict",
    "pipeline.c3desc":
      "The arbiter makes the final call and issues the verdict and work dispatch, ready to hand back to the main model.",
    "contract.kicker": "Wrap-up contract",
    "contract.title": "Every summon ends with a conclusion.",
    "contract.lead":
      "Budgets are enforced in code, not requested in a prompt. The panel nudges, locks tools, and falls back to the last reasoning summary rather than leaving a blank verdict.",
    "contract.thGuard": "Guard",
    "contract.thTrigger": "Trigger",
    "contract.thBehavior": "Behavior",
    "contract.r1guard": "Step nudge",
    "contract.r1trigger": "60% of the step budget (at least 3 steps)",
    "contract.r1behavior": "Injects a “start wrapping up” instruction.",
    "contract.r2guard": "Step lock",
    "contract.r2trigger": "100% of the step budget",
    "contract.r2behavior": "The child tool guard blocks evidence-gathering tools.",
    "contract.r3guard": "Active-work lock",
    "contract.r3trigger": "70% of the active-work limit, excluding tool wait",
    "contract.r3behavior": "Sets timeBudgetLocked and locks tools.",
    "contract.r4guard": "Empty-prose recovery",
    "contract.r4trigger": "A run stops without formal prose",
    "contract.r4behavior": "Runs one automatic wrap-up-only round, with no further evidence gathering.",
    "contract.r5guard": "Final fallback",
    "contract.r5trigger": "Still no prose",
    "contract.r5behavior":
      "Returns the last reasoning summary and flags emptyConclusion. A blank verdict is never left behind.",
    "contract.r6guard": "Route failover",
    "contract.r6trigger": "Zero-output failure within the first two steps",
    "contract.r6behavior":
      "Switches to an untried panelist route, preferring the same provider; up to 4 hops, never repeating a route.",
    "contract.note":
      "Failover is shown in the panel as a route chain with the original failure reason. Only when every fallback route fails does the stage fail.",
    "features.kicker": "Key properties",
    "features.title": "Built for hard problems, not demos.",
    "features.lead":
      "The design is opinionated: fixed stages, explicit permissions, one model source of truth, and motion that explains state changes.",
    "features.f1title": "Hard wrap-up contract",
    "features.f1desc":
      "Step and active-work budgets, an automatic wrap-up round, and an empty-conclusion fallback. The run always returns something the main model can act on.",
    "features.f2title": "Visible route failover",
    "features.f2desc":
      "A zero-output failure switches to an untried route, preferring the same provider. The full chain and the original failure reason stay visible.",
    "features.f3title": "One model source of truth",
    "features.f3desc":
      "Evidence, reviewer, arbiter, and daily main all read the host modelDirectories. No presets, no hand-typed routes, no second model list.",
    "features.f4title": "Bilingual UI",
    "features.f4desc":
      "Follows DSH's language setting live. Settings, runs, follow-ups, verdict/trail/dispatch tabs, errors, and ARIA labels share one dictionary.",
    "features.f5title": "Motion with a purpose",
    "features.f5desc":
      "Four durations, four curves, three travel distances; compositor-only properties and full prefers-reduced-motion support.",
    "features.f6title": "Accessibility",
    "features.f6desc":
      "WCAG AA contrast in light and dark themes, keyboard navigation, 44px touch targets, clear focus rings, and live status announcements.",
    "models.kicker": "Model selection",
    "models.title": "Every selectable model comes from DSH.",
    "models.lead":
      "The settings dropdown reads the host modelDirectories — the same catalog, provider display names, and reasoning efforts as the new-session model picker. The plugin keeps no second list.",
    "models.b1":
      "Validated before save: the Host checks every route and reasoning effort with llm.listProviders / listModels / resolveModelInfo.",
    "models.b2":
      "The consult_expert_panel tool re-validates the roster before it starts; the settings UI has no free-text route path.",
    "models.b3":
      "Fails closed when the catalog is unavailable: a degraded state with “Reload model catalog”, never a hand-typed fallback.",
    "models.b4": "/expert routes prints only the DSH catalog and explicitly rejects hand-typed routes.",
    "models.note": "The repository presets no provider or model. Choose a roster in Settings first.",
    "models.mockTitle": "DSH model picker",
    "models.mockBadge": "Same source as new sessions",
    "models.mockEffort": "Reasoning effort",
    "models.mockDefault": "Default",
    "models.mockHigh": "High",
    "models.mockFoot": "Only models and efforts from the host catalog",
    "install.kicker": "Install",
    "install.title": "Install, choose a roster, summon.",
    "install.lead":
      "The plugin presets no models. Install it, choose at least one evidence expert, then summon the panel.",
    "install.req": "Requires DSH >= 0.2.2-rc.1 < 0.3.0 and Node.js >= 20.",
    "install.s1title": "Install the plugin",
    "install.s1desc": "Use the npm package, or pin the GitHub tag when a registry mirror lags behind.",
    "install.s1code": `# npm package (0.3.0)
dsh plugin --profile web add dsh-expert-panel

# pinned GitHub tag
dsh plugin --profile web add 'github:veritaswiki/dsh-expert-panel#v0.3.0'`,
    "install.s2title": "Choose a roster",
    "install.s2desc":
      "Open Settings → DSH Expert Panel → Settings and select at least one evidence expert from the host catalog. Do the same for the reviewer, arbiter, and daily main model.",
    "install.s2code": `/expert routes   # inspect DSH's model catalog
/expert status   # inspect the current roster`,
    "install.s3title": "Summon",
    "install.s3desc":
      "Say “@Expert take a look” in the chat, or describe the blocker in the panel and press Start review.",
    "install.s3code": `/expert The concurrency bug still reproduces under load
/expert ask last Check the lock order around line 42`,
    "install.note":
      "npm 0.3.0 is the current release. If a registry mirror has not synced it, use the pinned GitHub tag above.",
    "reference.kicker": "Reference",
    "reference.title": "Configuration, commands, and API.",
    "reference.lead":
      "The public surface is small and validated. Everything below is taken from the 0.3.0 implementation.",
    "config.title": "Configuration",
    "config.lead":
      "Exactly eight keys, all editable in Settings. Routes and reasoning efforts must exist in DSH's catalog.",
    "config.thKey": "Key",
    "config.thType": "Type",
    "config.thDefault": "Default",
    "config.thBehavior": "Behavior",
    "config.finalDesc": "Stage ③ arbiter. When unset, the first evidence expert takes the role.",
    "config.panelistsDesc":
      "Stage ① evidence experts. Parallel width equals the array length; at least one configured entry is required.",
    "config.reviewerDesc": "Stage ② reviewer. When unset, the first evidence expert takes the role.",
    "config.arbiterDesc": "Enables stage ③. When false, only stages ① and ② run.",
    "config.workerDesc": "The “hand back to main” target in the dispatch. It does not affect execution.",
    "config.approvalDesc":
      "Shows a confirmation card for model-initiated requests. A user-issued /expert does not. The card times out after 240 seconds.",
    "config.stepsDesc":
      "Range 4–90, step 1. Per-expert step budget; the guard forces wrap-up at the limit.",
    "config.timeoutDesc":
      "Range 60–3600, step 1. Per-expert active-work limit in seconds, excluding tool wait.",
    "config.note":
      "An expert is { label?, provider, model, reasoningEffort? }. Settings persist to ~/.dsh/state/expert-panel-settings.json (or $DSH_HOME/state/expert-panel-settings.json).",
    "commands.title": "Slash commands",
    "commands.lead": "Commands run in the conversation; the panel uses the same review pipeline.",
    "commands.thCommand": "Command",
    "commands.thPurpose": "Purpose",
    "commands.c1desc": "Start a three-stage review. The arbiter is on by default.",
    "commands.c2desc":
      "Send a second or later round to an expert already summoned in this session.",
    "commands.c3desc": "List real routes and reasoning efforts from DSH's model catalog.",
    "commands.c4desc": "Show the roster, session statistics, and resident experts.",
    "commands.c5desc": "Let the experts inherit this session's full history.",
    "api.title": "HTTP API",
    "api.lead":
      "Every route passes the host connection trust fence before URL, method, body, or host state is read.",
    "api.thMethod": "Method",
    "api.thPath": "Path",
    "api.thDesc": "Description",
    "api.a1desc": "Run records, runGroups, and configuration.",
    "api.a2desc": "Save configuration after catalog validation; supports explicit slot clearing.",
    "api.a3desc": "Child-session tool trail.",
    "api.a4desc": "Interrupt running experts.",
    "api.a5desc": "Start /expert or ask from the panel against a live session.",
    "api.note":
      "Bodies are capped at 64 KB. An unavailable catalog returns 503; an unlisted route returns 400; an offline summon target returns 409; a missing command handler returns 501.",
    "develop.kicker": "Development",
    "develop.title": "Layered by construction.",
    "develop.lead":
      "An acyclic backend, a deterministic client bundle, single-source contracts, and an architecture gate that runs in CI.",
    "develop.note":
      "84 contract, engine, store, HTTP, client, and i18n tests. CI covers Node 20 and Node 22. client.js is generated; do not edit it directly.",
    "develop.arch1": "pure contracts",
    "develop.arch2": "persistence / digest",
    "develop.arch3": "catalog / prompts / runs",
    "develop.arch4": "three-stage engine",
    "develop.arch5": "trust fence",
    "develop.arch6": "plugin wiring",
    "troubleshoot.kicker": "Troubleshooting",
    "troubleshoot.title": "When something does not line up.",
    "troubleshoot.lead":
      "Most failures are configuration or catalog state, and the plugin reports them explicitly rather than guessing.",
    "troubleshoot.t1title": "No roster configured",
    "troubleshoot.t1desc":
      "Open Settings and select at least one evidence expert. The plugin presets no models. /expert routes shows the catalog.",
    "troubleshoot.t2title": "Catalog unavailable or route rejected",
    "troubleshoot.t2desc":
      "Check the provider and model credentials in DSH, then choose Reload model catalog. 503 means the catalog is unavailable; 400 means the route or effort is not listed.",
    "troubleshoot.t3title": "summon returns 409",
    "troubleshoot.t3desc":
      "The target session is offline. Open it and retry, or type /expert directly in the conversation. The panel does not queue commands for offline sessions.",
    "troubleshoot.t4title": "A run ends with an empty conclusion",
    "troubleshoot.t4desc":
      "The run hit a budget or was interrupted before formal prose. Open the Trail tab, narrow the problem, raise maxStepsPerExpert or expertTimeoutSeconds, or try a different roster.",
    "troubleshoot.t5title": "npm installs an older version",
    "troubleshoot.t5desc":
      "A registry mirror is behind. Install the pinned GitHub tag instead: github:veritaswiki/dsh-expert-panel#v0.3.0.",
    "troubleshoot.t6title": "DSH rejects the plugin at load time",
    "troubleshoot.t6desc":
      "Check the version contract: DSH >= 0.2.2-rc.1 < 0.3.0 and Node.js >= 20. Settings also needs @deepseek-ai/dsh-client-ui-model-selection.",
    "footer.tagline": "built for DeepSeek Harness",
    "footer.readmeEn": "English README",
    "footer.readmeZh": "中文 README",
    "code.copy": "Copy",
    "code.copied": "Copied",
  };

  const ZH = {
    "page.title": "DSH 专家团 · DeepSeek Harness 三阶段对抗式评审",
    "meta.description":
      "主力模型卡住时，DSH 专家团在硬性步数与有效工时预算下运行三阶段对抗式评审，产出可直接执行的工作部署指派单。所有模型都来自 DSH 自己的模型目录。",
    "meta.ogTitle": "DSH 专家团 · 三阶段对抗式评审",
    "meta.ogDescription":
      "并行取证、强制交叉互审、可选终裁。硬性预算保证每次召唤都有结论；所有模型都来自 DSH 自己的模型目录。",
    "meta.ogLocale": "zh_CN",
    "a11y.skip": "跳到主要内容",
    "brand.name": "DSH 专家团",
    "nav.label": "主导航",
    "nav.pipeline": "流水线",
    "nav.contract": "收口契约",
    "nav.models": "模型选择",
    "nav.install": "安装",
    "nav.reference": "参考",
    "nav.develop": "开发",
    "lang.label": "语言",
    "hero.eyebrow": "DeepSeek Harness 插件 · 0.3.0",
    "hero.title": "对抗式评审。<br><span>交付的是指派单，<span class=\"nowrap\">不是聊天。</span></span>",
    "hero.lead":
      "① 并行取证 → ② 交叉互审 → ③ 终裁定稿。<span class=\"nowrap\">步数与有效工时</span>双重预算保证每次召唤都有结论；所有模型都来自 DSH 自己的模型目录。",
    "hero.install": "开始安装",
    "hero.github": "查看 GitHub",
    "hero.fact1": "个固定阶段",
    "hero.fact2": "条收口预算",
    "hero.fact3": "跳灾备上限",
    "hero.fact4": "份可执行指派单",
    "hero.shotAlt": "DSH 专家团运行页",
    "hero.caption": "运行页：一次评审一张流水线卡，阶段、预算与灾备一目了然。",
    "pipeline.kicker": "三阶段流水线",
    "pipeline.title": "一条固定的对抗流水线，而不是更大的模型池",
    "pipeline.lead":
      "每个阶段都有明确权限与产出。交叉互审不可跳过；终裁可以关闭，只跑前两轮。",
    "pipeline.tag1": "只读 · 并行",
    "pipeline.c1title": "并行取证",
    "pipeline.c1desc":
      "每位取证专家独立核查代码与证据，各自产出带行号的报告，不共享中间结论。",
    "pipeline.tag2": "只读 · 强制",
    "pipeline.c2title": "交叉互审",
    "pipeline.c2desc":
      "互审官逐条挑刺、推翻错误结论，收敛出唯一方案。没有旁路模式。",
    "pipeline.tag3": "可写 · 可关闭",
    "pipeline.c3title": "终裁定稿",
    "pipeline.c3desc":
      "终裁专家最终把关，下发裁决与工作部署指派单，可直接交回主力模型执行。",
    "contract.kicker": "收口契约",
    "contract.title": "每次召唤都以结论收尾。",
    "contract.lead":
      "预算由代码强制执行，不靠提示词自觉。面板会提醒、锁定工具，并在没有正文时回退最后推理摘要，绝不留空白裁决。",
    "contract.thGuard": "保护机制",
    "contract.thTrigger": "触发条件",
    "contract.thBehavior": "行为",
    "contract.r1guard": "步数提醒",
    "contract.r1trigger": "步数预算的 60%（至少 3 步）",
    "contract.r1behavior": "注入“开始收口”提示。",
    "contract.r2guard": "步数锁定",
    "contract.r2trigger": "步数预算的 100%",
    "contract.r2behavior": "子代理工具守卫锁死取证类工具。",
    "contract.r3guard": "有效工时锁定",
    "contract.r3trigger": "有效工时上限的 70%，不含工具等待",
    "contract.r3behavior": "置 timeBudgetLocked 并锁定工具。",
    "contract.r4guard": "零正文续跑",
    "contract.r4trigger": "运行结束但没有正式正文",
    "contract.r4behavior": "自动续跑一轮只收口、不再取证。",
    "contract.r5guard": "最终兜底",
    "contract.r5trigger": "仍然没有正文",
    "contract.r5behavior":
      "回退最后推理摘要并标记 emptyConclusion。绝不留空白裁决。",
    "contract.r6guard": "路由灾备",
    "contract.r6trigger": "前两步内以 0 输出失败",
    "contract.r6behavior":
      "切换到未尝试过的取证路由，优先同 provider；最多 4 跳，不重复已试路由。",
    "contract.note":
      "面板会把灾备显示为带原失败原因的路由链。只有所有备用路由都失败时，该阶段才判定失败。",
    "features.kicker": "关键特性",
    "features.title": "为硬问题设计，不为演示设计。",
    "features.lead":
      "设计是有取舍的：固定阶段、明确权限、单一模型来源，以及为状态变化服务的动效。",
    "features.f1title": "硬性收口契约",
    "features.f1desc":
      "步数与有效工时预算、自动续跑收口、空结论兜底。每次运行都返回主力模型可以执行的内容。",
    "features.f2title": "可见的路由灾备",
    "features.f2desc":
      "0 输出失败时切换到未尝试过的路由，优先同 provider。完整灾备链与原失败原因始终可见。",
    "features.f3title": "单一模型来源",
    "features.f3desc":
      "取证、互审、终裁、日常主力全部读取宿主 modelDirectories。不预置、不手填、不维护第二份清单。",
    "features.f4title": "中英双语界面",
    "features.f4desc":
      "跟随 DSH 语言设置即时切换。设置、运行、追问、裁决/轨迹/任务单、错误与 ARIA 标签共用一份词典。",
    "features.f5title": "有目的的动效",
    "features.f5desc":
      "4 档时长、4 条曲线、3 档位移；只动合成层属性，完整尊重 prefers-reduced-motion。",
    "features.f6title": "可访问性",
    "features.f6desc":
      "深浅色 WCAG AA 对比度、键盘导航、44px 触控区、清晰焦点环与状态播报。",
    "models.kicker": "模型选择",
    "models.title": "所有可选模型都来自 DSH。",
    "models.lead":
      "设置页下拉读取宿主 modelDirectories —— 和新会话窗口选模型是同一份目录、同一份 provider 显示名与推理档位。插件不维护第二份清单。",
    "models.b1":
      "保存前校验：Host 用 llm.listProviders / listModels / resolveModelInfo 校验每条路由与推理档位。",
    "models.b2": "consult_expert_panel 在启动前会再次校验阵容；设置页没有手填路由入口。",
    "models.b3":
      "目录不可用就失败关闭：显示降级提示与「重新加载模型目录」，不退回手填。",
    "models.b4": "/expert routes 只打印 DSH 目录，并明确不支持手填未列出的路由。",
    "models.note": "仓库不预置任何 provider 或 model。第一次使用先去设置页选阵容。",
    "models.mockTitle": "DSH 模型选择",
    "models.mockBadge": "与新会话窗口同源",
    "models.mockEffort": "推理档位",
    "models.mockDefault": "默认",
    "models.mockHigh": "高",
    "models.mockFoot": "仅列出宿主目录中的模型与档位",
    "install.kicker": "安装",
    "install.title": "安装、选阵容、召唤。",
    "install.lead": "插件不预置模型。装好后至少选一位取证专家，再召唤专家团。",
    "install.req": "需要 DSH >= 0.2.2-rc.1 < 0.3.0 与 Node.js >= 20。",
    "install.s1title": "安装插件",
    "install.s1desc": "使用 npm 包；如果 registry 镜像滞后，改用固定 GitHub tag。",
    "install.s1code": `# npm 包（0.3.0）
dsh plugin --profile web add dsh-expert-panel

# 固定 GitHub tag
dsh plugin --profile web add 'github:veritaswiki/dsh-expert-panel#v0.3.0'`,
    "install.s2title": "选择阵容",
    "install.s2desc":
      "打开「设置 → DSH 专家团 → 设置」，从宿主模型目录至少选一位取证专家。互审、终裁、日常主力同理。",
    "install.s2code": `/expert routes   # 查看 DSH 模型目录
/expert status   # 查看当前阵容`,
    "install.s3title": "召唤",
    "install.s3desc":
      "在对话里说「@专家 帮我看看」，或在面板描述卡点后点「发起评审」。",
    "install.s3code": `/expert 这个并发 bug 在高负载下仍能复现
/expert ask last 继续核查第 42 行附近的锁顺序`,
    "install.note":
      "npm 0.3.0 是当前版本。如果 registry 镜像尚未同步，请使用上面的固定 GitHub tag。",
    "reference.kicker": "参考",
    "reference.title": "配置、命令与 API。",
    "reference.lead": "公开接口很小，而且都经过校验。以下内容均来自 0.3.0 实现。",
    "config.title": "配置",
    "config.lead":
      "只有 8 个键，全部可在设置页修改。路由与推理档位必须存在于 DSH 目录中。",
    "config.thKey": "键",
    "config.thType": "类型",
    "config.thDefault": "默认值",
    "config.thBehavior": "行为",
    "config.finalDesc": "③ 终裁专家。留空时由第一位取证专家承担。",
    "config.panelistsDesc":
      "① 取证专家。并行数等于数组长度；至少配置一位才能运行。",
    "config.reviewerDesc": "② 互审官。留空时由第一位取证专家承担。",
    "config.arbiterDesc": "启用 ③ 终裁。为 false 时只跑前两轮。",
    "config.workerDesc": "指派单中“交回主力”的目标；不影响执行。",
    "config.approvalDesc":
      "模型主动申请时显示确认卡；用户自己发起的 /expert 不弹。确认卡 240 秒超时。",
    "config.stepsDesc": "范围 4–90，步长 1。单次专家步数预算；到限强制收尾。",
    "config.timeoutDesc":
      "范围 60–3600，步长 1。单次有效工作时长上限（秒，不含工具等待）。",
    "config.note":
      "专家对象为 { label?, provider, model, reasoningEffort? }。配置持久化到 ~/.dsh/state/expert-panel-settings.json（或 $DSH_HOME/state/expert-panel-settings.json）。",
    "commands.title": "斜杠命令",
    "commands.lead": "命令在对话中执行；面板使用同一条评审流水线。",
    "commands.thCommand": "命令",
    "commands.thPurpose": "作用",
    "commands.c1desc": "发起三阶段评审，默认带终裁。",
    "commands.c2desc": "向本会话已召集的专家发起第 2+ 轮追问。",
    "commands.c3desc": "列出 DSH 模型目录中的真实路由与推理档位。",
    "commands.c4desc": "查看阵容、本会话统计与驻留专家。",
    "commands.c5desc": "让专家继承本会话完整历史。",
    "api.title": "HTTP API",
    "api.lead":
      "每个路由都先经过宿主 connection 信任围栏，再读取 URL、方法、请求体或宿主状态。",
    "api.thMethod": "方法",
    "api.thPath": "路径",
    "api.thDesc": "说明",
    "api.a1desc": "运行记录、runGroups 与配置。",
    "api.a2desc": "先经模型目录校验，再保存配置；支持显式清空专家位。",
    "api.a3desc": "子会话工具轨迹。",
    "api.a4desc": "中断运行中的专家。",
    "api.a5desc": "从面板向在线会话发起 /expert 或 ask。",
    "api.note":
      "请求体上限 64 KB。目录不可用返回 503；未列出的路由返回 400；目标会话离线返回 409；宿主未注册命令处理器返回 501。",
    "develop.kicker": "开发",
    "develop.title": "从结构上保证分层。",
    "develop.lead":
      "无环后端、确定性客户端打包、单一事实源契约，以及 CI 中的架构门禁。",
    "develop.note":
      "84 个契约、引擎、存储、HTTP、客户端与 i18n 单测。CI 覆盖 Node 20 与 Node 22。client.js 是生成文件，不要直接编辑。",
    "develop.arch1": "纯契约",
    "develop.arch2": "持久化 / 摘要",
    "develop.arch3": "目录 / 提示 / 记录",
    "develop.arch4": "三阶段引擎",
    "develop.arch5": "信任围栏",
    "develop.arch6": "插件装配",
    "troubleshoot.kicker": "故障排查",
    "troubleshoot.title": "当事情对不上时。",
    "troubleshoot.lead":
      "大多数失败来自配置或目录状态；插件会明确报告，而不是猜测。",
    "troubleshoot.t1title": "还没有配置阵容",
    "troubleshoot.t1desc":
      "打开设置，至少选择一位取证专家。插件不预置模型。/expert routes 可查看目录。",
    "troubleshoot.t2title": "模型目录不可用或路由被拒绝",
    "troubleshoot.t2desc":
      "检查 DSH 中的 provider 与模型凭据，然后点「重新加载模型目录」。503 表示目录不可用；400 表示路由或档位不在目录中。",
    "troubleshoot.t3title": "summon 返回 409",
    "troubleshoot.t3desc":
      "目标会话不在线。打开它后重试，或直接在对话里输入 /expert。面板不会为离线会话排队命令。",
    "troubleshoot.t4title": "运行以空结论结束",
    "troubleshoot.t4desc":
      "运行在产出正式正文前触发了预算或中断。打开「轨迹」页签，缩小问题范围，提高 maxStepsPerExpert 或 expertTimeoutSeconds，或换一套阵容。",
    "troubleshoot.t5title": "npm 装到旧版本",
    "troubleshoot.t5desc":
      "registry 镜像滞后。改用固定 GitHub tag：github:veritaswiki/dsh-expert-panel#v0.3.0。",
    "troubleshoot.t6title": "DSH 加载插件时报错",
    "troubleshoot.t6desc":
      "检查版本契约：DSH >= 0.2.2-rc.1 < 0.3.0，Node.js >= 20。设置页还需要 @deepseek-ai/dsh-client-ui-model-selection。",
    "footer.tagline": "为 DeepSeek Harness 而做",
    "footer.readmeEn": "English README",
    "footer.readmeZh": "中文 README",
    "code.copy": "复制",
    "code.copied": "已复制",
  };

  const DICTS = { en: EN, zh: ZH };
  let currentLang = "en";

  function queryLang() {
    const params = new URLSearchParams(window.location.search);
    const value = params.get("lang");
    if (value === "zh" || value === "en") return value;
    const hash = window.location.hash.match(/^#lang=(zh|en)$/);
    return hash ? hash[1] : null;
  }

  function storedLang() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value === "zh" || value === "en" ? value : null;
    } catch {
      return null;
    }
  }

  function detectLang() {
    return queryLang() || storedLang() || "en";
  }

  function applyLang(lang, options = {}) {
    const next = lang === "zh" ? "zh" : "en";
    const dict = DICTS[next];
    currentLang = next;
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
    document.title = dict["page.title"];

    document.querySelectorAll("[data-i18n], [data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n") || el.getAttribute("data-i18n-html");
      const value = dict[key];
      if (typeof value !== "string") return;
      const attr = el.getAttribute("data-i18n-attr");
      if (attr) {
        el.setAttribute(attr, value);
      } else if (el.hasAttribute("data-i18n-html")) {
        el.innerHTML = value;
      } else {
        el.textContent = value;
      }
    });

    document.querySelectorAll("[data-lang]").forEach((button) => {
      const active = button.getAttribute("data-lang") === next;
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    document.querySelectorAll("[data-shot-en][data-shot-zh]").forEach((image) => {
      const source = next === "zh" ? image.getAttribute("data-shot-zh") : image.getAttribute("data-shot-en");
      if (source) image.setAttribute("src", source);
    });

    if (options.persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage may be unavailable */
      }
    }

    if (options.updateUrl) {
      const url = new URL(window.location.href);
      if (next === "en") url.searchParams.delete("lang");
      else url.searchParams.set("lang", next);
      if (/^#lang=(zh|en)$/.test(url.hash)) url.hash = "";
      window.history.replaceState(null, "", url);
    }
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        const ok = document.execCommand("copy");
        area.remove();
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (error) {
        area.remove();
        reject(error);
      }
    });
  }

  function enhanceCodeBlocks() {
    document.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement && pre.parentElement.classList.contains("code-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "code-wrap";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-btn";
      button.setAttribute("data-i18n", "code.copy");
      button.textContent = DICTS[currentLang]["code.copy"];
      button.addEventListener("click", () => {
        copyText(pre.innerText)
          .then(() => {
            button.textContent = DICTS[currentLang]["code.copied"];
            button.classList.add("is-copied");
            window.setTimeout(() => {
              button.textContent = DICTS[currentLang]["code.copy"];
              button.classList.remove("is-copied");
            }, 1600);
          })
          .catch(() => {
            button.textContent = DICTS[currentLang]["code.copy"];
          });
      });
      wrap.appendChild(button);
    });
  }

  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => {
      const lang = button.getAttribute("data-lang") === "zh" ? "zh" : "en";
      applyLang(lang, { persist: true, updateUrl: true });
    });
  });

  applyLang(detectLang());
  enhanceCodeBlocks();

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && "IntersectionObserver" in window) {
    const targets = document.querySelectorAll(
      ".hero-copy, .hero-shot, .section-head, .pipeline-card, .feature-card, .spec-table, .ref-block, .step, .arch-card, .model-mock, .troubleshoot-item, .requirements, .release-note",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    targets.forEach((el) => {
      el.classList.add("reveal");
      observer.observe(el);
    });
    // Never leave content hidden if an observer callback is missed (for example
    // when the page is restored from the back/forward cache).
    window.setTimeout(() => {
      targets.forEach((el) => el.classList.add("is-visible"));
    }, 1800);
  }
})();
