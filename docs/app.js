(() => {
  const STORAGE_KEY = "dsh-expert-panel-lang";

  const ZH = {
    "page.title": "DSH 专家团 · 三阶段对抗式评审",
    "meta.description":
      "主力模型卡住时，用一次带硬性收口契约的跨模型对抗式评审，产出可直接执行的裁决与工作部署指派单。所有模型只从 DSH 模型选择目录中选。",
    "a11y.skip": "跳到主要内容",
    "brand.name": "DSH 专家团",
    "brand.sub": "dsh-expert-panel",
    "nav.pipeline": "流程",
    "nav.features": "特性",
    "nav.models": "模型选择",
    "nav.install": "安装",
    "nav.develop": "开发",
    "hero.eyebrow": "DeepSeek Harness 插件 · 0.3.0",
    "hero.title": "主力模型卡住时，<br><span>让专家团把结论<br>带回来。</span>",
    "hero.lead":
      "① 并行取证 → ② 交叉互审 → ③ 终裁定稿。步数与有效工时<span class=\"nowrap\">双重收口</span>，保证每次召唤都有结论；<br>模型只从 DSH 模型目录中选。",
    "hero.install": "开始安装",
    "hero.github": "查看 GitHub",
    "hero.fact1": "阶段固定流水线",
    "hero.fact2": "条预算收口",
    "hero.fact3": "份可执行指派单",
    "hero.shotAlt": "DSH 专家团运行页截图",
    "hero.caption": "运行页：一次评审 = 一张流水线卡，阶段、预算与灾备一目了然。",
    "pipeline.kicker": "三阶段流程",
    "pipeline.title": "不是“多问几个模型”，而是一条固定的对抗流水线",
    "pipeline.lead": "每个阶段都有明确权限与产出，交叉互审不可跳过；终裁可以关闭，只跑前两轮。",
    "pipeline.tag1": "只读 · 并行",
    "pipeline.c1title": "并行取证",
    "pipeline.c1desc": "多位专家独立核查代码与证据，各自产出带行号的证据报告，不共享中间结论。",
    "pipeline.c1meta": "panelists · N 位并行",
    "pipeline.tag2": "只读 · 强制",
    "pipeline.c2title": "交叉互审",
    "pipeline.c2desc": "互审官逐条挑刺、推翻错误结论，收敛出唯一执行方案。没有旁路模式。",
    "pipeline.c2meta": "reviewer · 单轮",
    "pipeline.tag3": "可写 · 可关闭",
    "pipeline.c3title": "终裁定稿",
    "pipeline.c3desc": "终裁专家最终把关，下发《裁决与后续工作部署指派单》，可直接交回主力执行。",
    "pipeline.c3meta": "finalExpert · enableArbiter",
    "features.kicker": "核心特性",
    "features.title": "把“不确定”压成“可执行”",
    "features.lead": "硬收口、真灾备、单一模型来源，再加一套为状态变化设计的动效语言。",
    "features.f1title": "硬性收口契约",
    "features.f1desc":
      "步数 60% 提示收口、有效工时 70% 锁工具、步数 100% 锁取证；零正文自动续跑一轮，仍无正文则回退推理摘要并标记空结论。绝不留空白结案。",
    "features.f2title": "路由灾备",
    "features.f2desc": "专家首步 0 输出时自动切换备用路由，保留完整灾备链与原路由失败原因，面板就地可见。",
    "features.f3title": "模型目录单一来源",
    "features.f3desc": "取证、互审、终裁、日常主力全部读取宿主 modelDirectories；不预置、不手填、不维护第二份清单。",
    "features.f4title": "中英双语界面",
    "features.f4desc": "跟随 DSH 语言设置即时切换；设置、运行、追问、裁决/轨迹/任务单与 ARIA 标签全部覆盖。",
    "features.f5title": "Apple 级动效",
    "features.f5desc": "4 档时长、4 条曲线、3 档位移；只动 transform / opacity / clip-path，尊重 prefers-reduced-motion。",
    "features.f6title": "可访问性",
    "features.f6desc": "深浅色 WCAG AA、390px 手机、键盘导航、44px 触控区与清晰焦点环。",
    "models.kicker": "模型选择",
    "models.title": "所有可选模型，都来自 DSH 自己的模型选择。",
    "models.lead":
      "设置页的专家下拉读取宿主 modelDirectories —— 和新会话窗口选模型是同一份目录、同一份 provider 显示名与推理档位。插件不维护第二份模型清单。",
    "models.b1": "保存前校验：Host 用 llm.listProviders / listModels / resolveModelInfo 校验每条路由与推理档位。",
    "models.b2": "运行前再校验：手改配置文件也无法绕过；未列出的模型不会启动。",
    "models.b3": "目录不可用就失败关闭：显示降级提示与「重新加载模型目录」，不退回手填。",
    "models.b4": "/expert routes 只打印 DSH 目录，并明确不支持手填未列出的路由。",
    "models.note": "仓库不预置任何 provider / model。第一次使用先去设置页选阵容。",
    "models.mockTitle": "DSH 模型选择",
    "models.mockBadge": "与新会话窗口同源",
    "models.mockEffort": "推理档位",
    "models.mockDefault": "默认",
    "models.mockHigh": "高",
    "models.mockFoot": "仅列出宿主目录中的模型与档位",
    "motion.kicker": "交互与动效",
    "motion.title": "动效不是装饰，是状态的语法。",
    "motion.lead": "所有过渡都为“发生了什么”服务：阶段推进、预算锁定、灾备切换、同步成功或失败。",
    "motion.s1": "4 档时长",
    "motion.s2": "条缓动曲线",
    "motion.s3": "档位移",
    "motion.s4": "布局抖动（CLS）",
    "motion.n1": "只动合成层属性：clip-path 滑动指示器、translateX 骨架光扫、scaleX 进度条、0fr ↔ 1fr 高度过渡。",
    "motion.n2": "数值用 requestAnimationFrame 直接写 DOM + tabular-nums，零 React 帧重渲染。",
    "motion.n3": "57 卡滚动与切换压测稳定；prefers-reduced-motion 下只保留状态色与文案切换。",
    "install.kicker": "安装",
    "install.title": "三步开始",
    "install.lead": "插件不预置模型；装好后先选阵容，再召唤。",
    "install.s1title": "安装插件",
    "install.s1desc": "在 DSH 里让 Agent 用 plugin_manager 安装，或从源码挂到 profile。",
    "install.s2title": "选阵容",
    "install.s2desc":
      "打开「设置 → DSH 专家团 → 设置」，从宿主模型目录至少选 1 位取证专家；终裁 / 互审 / 日常主力同理。",
    "install.s3title": "召唤",
    "install.s3desc": "在对话里说「@专家 帮我看看」，或在面板描述卡点后点「发起评审」。",
    "install.note":
      "npm 包版本为 0.3.0；安装：dsh plugin --profile web add dsh-expert-panel。若 registry 尚未同步，可先用 GitHub spec 或本地路径。",
    "develop.kicker": "开发与验证",
    "develop.title": "为长期维护而设计",
    "develop.lead": "分层无环架构、确定性客户端打包、单一事实源契约，并由 arch-check 在 CI 中自动防回归。",
    "develop.note": "84 个契约 / 引擎 / 存储 / HTTP / 前端 / i18n 单测；CI 覆盖 Node 20 与 22。",
    "develop.arch1": "纯契约",
    "develop.arch2": "持久化 / 摘要",
    "develop.arch3": "目录 / 提示 / 记录",
    "develop.arch4": "三阶段引擎",
    "develop.arch5": "信任围栏",
    "develop.arch6": "插件装配",
    "footer.tagline": "为 DeepSeek Harness 而做",
    "footer.github": "GitHub",
    "footer.readme": "中文 README",
    "footer.readmeEn": "English README",
  };

  const EN = {
    "page.title": "DSH Expert Panel · Three-stage adversarial review",
    "meta.description":
      "When the main model is stuck, run one adversarial cross-model review under a hard wrap-up contract and get an executable verdict and work dispatch. Every model comes from DSH's own model picker.",
    "a11y.skip": "Skip to content",
    "brand.name": "DSH Expert Panel",
    "brand.sub": "dsh-expert-panel",
    "nav.pipeline": "Pipeline",
    "nav.features": "Features",
    "nav.models": "Models",
    "nav.install": "Install",
    "nav.develop": "Develop",
    "hero.eyebrow": "DeepSeek Harness plugin · 0.3.0",
    "hero.title": "When the main model is stuck,<br><span>the panel brings back a conclusion.</span>",
    "hero.lead":
      "① Parallel evidence → ② Cross-review → ③ Arbiter verdict. Step and <span class=\"nowrap\">active-work wrap-up</span> guards guarantee a conclusion every time; every model comes from DSH's own model picker.",
    "hero.install": "Install",
    "hero.github": "View GitHub",
    "hero.fact1": "fixed stages",
    "hero.fact2": "wrap-up budgets",
    "hero.fact3": "executable dispatch",
    "hero.shotAlt": "DSH Expert Panel run view",
    "hero.caption": "Run view: one review = one pipeline card, with stages, budgets, and failover at a glance.",
    "pipeline.kicker": "Three-stage pipeline",
    "pipeline.title": "Not “ask a few more models” — a fixed adversarial pipeline",
    "pipeline.lead": "Every stage has explicit permissions and output. Cross-review cannot be skipped; the arbiter can be turned off to run only the first two stages.",
    "pipeline.tag1": "Read-only · parallel",
    "pipeline.c1title": "Parallel evidence",
    "pipeline.c1desc": "Experts inspect code and evidence independently, each producing a line-referenced report without sharing intermediate conclusions.",
    "pipeline.c1meta": "panelists · N in parallel",
    "pipeline.tag2": "Read-only · mandatory",
    "pipeline.c2title": "Cross-review",
    "pipeline.c2desc": "The reviewer challenges every claim, overturns wrong conclusions, and converges on one plan. There is no bypass mode.",
    "pipeline.c2meta": "reviewer · one round",
    "pipeline.tag3": "Can write · toggleable",
    "pipeline.c3title": "Arbiter verdict",
    "pipeline.c3desc": "The arbiter makes the final call and issues the verdict and work dispatch, ready to hand back to the main model.",
    "pipeline.c3meta": "finalExpert · enableArbiter",
    "features.kicker": "Key features",
    "features.title": "Turn uncertainty into something executable",
    "features.lead": "A hard wrap-up contract, real failover, one model source of truth, and a motion language designed around state changes.",
    "features.f1title": "Hard wrap-up contract",
    "features.f1desc":
      "Nudge at 60% of steps, tool lock at 70% of active work, evidence lock at 100% of steps; one automatic wrap-up round when prose is empty, then a reasoning-summary fallback flagged as an empty conclusion. Never a blank verdict.",
    "features.f2title": "Route failover",
    "features.f2desc": "If an expert fails at step 1 with zero output, the panel switches to a fallback route and keeps the full failover chain and original failure reason visible.",
    "features.f3title": "One model source of truth",
    "features.f3desc": "Evidence, reviewer, arbiter, and daily main all read the host modelDirectories; no presets, no hand-typed routes, no second model list.",
    "features.f4title": "Bilingual UI",
    "features.f4desc": "Follows DSH's language setting live; settings, runs, follow-ups, verdict/trail/dispatch tabs, and ARIA labels are all covered.",
    "features.f5title": "Apple-grade motion",
    "features.f5desc": "4 durations, 4 curves, 3 travel distances; only transform / opacity / clip-path, and prefers-reduced-motion is respected.",
    "features.f6title": "Accessibility",
    "features.f6desc": "Light/dark WCAG AA, 390px phones, keyboard navigation, 44px touch targets, and clear focus rings.",
    "models.kicker": "Model selection",
    "models.title": "Every selectable model comes from DSH's own model picker.",
    "models.lead":
      "The settings dropdown reads the host modelDirectories — the same catalog, provider display names, and reasoning efforts as the new-session model picker. The plugin keeps no second model list.",
    "models.b1": "Validated before save: the Host checks every route and reasoning effort with llm.listProviders / listModels / resolveModelInfo.",
    "models.b2": "Validated again before every run: hand-editing the config cannot bypass it; unlisted models never start.",
    "models.b3": "Fails closed when the catalog is unavailable: a degraded state with “Reload model catalog”, never a hand-typed fallback.",
    "models.b4": "/expert routes prints only the DSH catalog and explicitly rejects hand-typed routes.",
    "models.note": "The repository presets no provider / model. Choose a roster in Settings first.",
    "models.mockTitle": "DSH model picker",
    "models.mockBadge": "Same source as new sessions",
    "models.mockEffort": "Reasoning effort",
    "models.mockDefault": "Default",
    "models.mockHigh": "High",
    "models.mockFoot": "Only models and efforts from the host catalog",
    "motion.kicker": "Interaction & motion",
    "motion.title": "Motion is not decoration; it is the grammar of state.",
    "motion.lead": "Every transition explains what happened: stage progress, budget lock, failover, sync success or failure.",
    "motion.s1": "durations",
    "motion.s2": "easing curves",
    "motion.s3": "travel distances",
    "motion.s4": "layout shift (CLS)",
    "motion.n1": "Compositor-only properties: clip-path sliding indicators, translateX skeleton sweeps, scaleX progress bars, 0fr ↔ 1fr height transitions.",
    "motion.n2": "Numbers are written straight to the DOM with requestAnimationFrame + tabular-nums, with zero React frame re-renders.",
    "motion.n3": "Stable under a 57-card scroll/switch stress test; prefers-reduced-motion keeps only state colors and copy changes.",
    "install.kicker": "Install",
    "install.title": "Start in three steps",
    "install.lead": "The plugin presets no models. Choose a roster after installing, then summon.",
    "install.s1title": "Install the plugin",
    "install.s1desc": "Ask the agent to install it with plugin_manager in DSH, or mount it from source into a profile.",
    "install.s2title": "Choose a roster",
    "install.s2desc":
      "Open Settings → DSH Expert Panel → Settings and select at least one evidence expert from the host catalog; do the same for the arbiter, reviewer, and daily main model.",
    "install.s3title": "Summon",
    "install.s3desc": "Say “@Expert take a look” in the chat, or describe the blocker in the panel and press Start review.",
    "install.note":
      "The npm package is version 0.3.0; install with dsh plugin --profile web add dsh-expert-panel. If the registry has not synced yet, use the GitHub spec or a local path.",
    "develop.kicker": "Development & verification",
    "develop.title": "Built for long-term maintenance",
    "develop.lead": "Acyclic layers, deterministic client bundling, single-source contracts, and an arch-check gate in CI.",
    "develop.note": "84 contract / engine / store / HTTP / client / i18n tests; CI covers Node 20 and 22.",
    "develop.arch1": "pure contracts",
    "develop.arch2": "persistence / digest",
    "develop.arch3": "catalog / prompts / runs",
    "develop.arch4": "three-stage engine",
    "develop.arch5": "trust fence",
    "develop.arch6": "plugin wiring",
    "footer.tagline": "built for DeepSeek Harness",
    "footer.github": "GitHub",
    "footer.readme": "Chinese README",
    "footer.readmeEn": "English README",
  };

  const DICTS = { zh: ZH, en: EN };

  function detectLang() {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("lang");
    if (query === "zh" || query === "en") return query;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "zh" || stored === "en") return stored;
    } catch {
      /* storage may be unavailable */
    }
    return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
  }

  function applyLang(lang) {
    const dict = DICTS[lang] || ZH;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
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
      const active = button.getAttribute("data-lang") === lang;
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }

  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => {
      applyLang(button.getAttribute("data-lang") === "en" ? "en" : "zh");
    });
  });

  applyLang(detectLang());

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && "IntersectionObserver" in window) {
    const targets = document.querySelectorAll(
      ".hero-copy, .hero-shot, .section-head, .pipeline-card, .feature-card, .stat, .motion-notes p, .step, .arch-card, .model-mock",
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
