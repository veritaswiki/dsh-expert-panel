# Changelog

## [0.3.0] - 2026-12-01

### Changed

- **产品名统一为「DSH 专家团」**：界面、locale、README、CHANGELOG 与设置引导统一；包名/仓库保持 `dsh-expert-panel`。
- **运行页按一次评审聚合**：新增 `runGroups`，把 ① 并行取证 → ② 交叉互审 → ③ 终裁定稿折叠成一张流水线卡；历史记录按 `runId` 聚合，重启后仍可平铺回退。
- **实时预算可视化**：每位运行中的专家显示步数（60% 提示、100% 锁）与有效工时（70% 收口）双预算条；步数锁标「100% 锁工具」、工时锁标「70% 锁工具」，正在执行的工具显示「收尾中」，运行中状态点改为品牌色。
- **路由灾备可见**：`runExpert` 用 append-only 的 `failoverHistory` 记录每次切换（含 source / target 角色）并去重已试路由防止循环跳变；连续灾备不会被覆盖，面板就地显示接替关系，指派单账本也会去重列出完整灾备链。
- **设置页重排为 ① 取证 → ② 互审 → ③ 终裁 → 日常主力 → 门禁与收口**；互审/终裁支持「跟随第一位取证专家」的自动语义；日常主力改为指派单的「交回主力」抬头。
- **自动保存成为唯一保存模型**：180ms 防抖、串行请求、序列守卫、保存状态胶囊（改动自动保存 / 正在同步 / 已同步 · HH:mm / 同步失败 · 重试）；删除底部「立即保存」按钮。
- **动效系统**：4 档时长（90/160/240/360ms）、4 条曲线（含 `ease-spring`）、3 档位移（4/8/12px）；全合成层属性（`clip-path` 分段指示器与共享筛选下划线、`translateX` 骨架光扫、`::after` 合成层锚点高亮环、方向感知页签切换、零 React 重渲染且可打断的 `AnimatedNumber`、双层图标变形复制按钮、懒挂载折叠与 20 条渐进历史分页）；完整尊重 `prefers-reduced-motion`。
- 版本 `0.3.0`；`maxStepsPerExpert` 允许 4–90，`expertTimeoutSeconds` 允许 60–3600，与设置页预设及 HTTP 校验一致，且移除只读专家的 20 步隐形上限截断。

### Added

- **真实 `POST /expert-panel/api/summon`**：面板可向在线会话发起 `/expert` 或 `ask`；当面板未绑定会话时自动识别唯一在线会话，多在线会话时提供内联目标会话选择；会话不在线返回 409，不再把命令复制到剪贴板假装成功。
- **取证阵容优先级调整**：已选专家支持点 `↑` 一键提升优先级（决定默认互审/终裁与灾备顺序），无需先取消再重选。
- **空阵容冷启动**：未配置时隐藏不可用的发起框，给出三步流程、模型目录状态与「选择专家阵容」；宿主模型目录为空时显示可重试的降级诊断并禁用空白下拉。
- **断连状态**：宿主不可达时显示专门的「未连接到 DSH 宿主」状态与重连按钮，不再误报「未配置阵容」；在线断连横幅支持平滑展开与收起。
- **完成态就地操作**：裁决 / 轨迹 / 任务单三页签（消除重复按钮、切页签不跳动、无正文失败记录可直接看轨迹）；Markdown 渲染（h1–h6 标题、引用块、列表、代码、表格）；复制完整指派单、打开终裁会话、按专家追问；追问输入按卡片精准聚焦，Enter 发送、Esc 取消。
- **收尾二次确认**：第一次点击变为确认条并默认聚焦安全的「取消」按钮，带 GPU 倒计时条、Esc 取消并恢复焦点至触发按钮、点外部取消，4.2 秒自动复原；全部收尾仅在有多个运行批次时出现。
- **可访问性**：语义化 checkbox/switch/tab、WAI-ARIA 方向键/Home/End 导航、focus-visible、44px 触控区、深浅色 WCAG AA 对比度（含主按钮与完成节点）、`aria-live` 状态播报、减少动态效果与非动效色彩反馈。
- **模型选择强制单一来源**：新增 Host 侧 `lib/model-catalog.js`，在每次保存配置与每次启动评审前用 DSH 的 `llm.listProviders()` / `listModels()` / `resolveModelInfo()` 校验每一条 provider/model 与推理档位；未列出的路由返回 400/拒绝启动，模型目录不可用时失败关闭（503 / 明确提示），不再接受手填或适配器“可能接受”的未列出模型。`/expert routes` 改为只打印 DSH 模型目录，并明确不支持手填路由。
- **中英双语界面**：客户端注册 `ctx.locale` 的 `expert-panel` 命名空间，内置完整中英词典；设置、运行、追问、裁决/轨迹/任务单、空状态、错误与 ARIA 标签跟随 DSH 语言设置即时切换；`locale/zh.json` 与 `locale/en.json` 同步更新。
- **双语 GitHub Pages 与 README**：新增 `docs/` 双语落地页与 `.github/workflows/pages.yml`，重写 `README.md` / `README.en.md`，补齐语言切换、0.3.0 特性、DSH 模型选择规则、架构与安装说明。

### Fixed

- 修复 `/expert` 命令与面板召唤的 `tier` 暂时性死区（TDZ）崩溃，并透传附件到取证、互审、终裁三个阶段。
- 修复增减 `panelists` 后 `maxPanelists` 停留在初始值导致只跑部分专家的问题，统一以已配置 `panelists` 为单一事实来源。
- 修复路由灾备子会话标签保留失败模型名、以及全部路由连续 0 输出失败时可能循环灾备的问题；修复阶段条在灾备后仍显示原失败专家的问题。
- 修复 `POST /api/stop` 误伤同会话已完成历史记录及收尾后被 `aborted` 覆盖的问题；改为只中断运行中子会话并锁定 `interrupted` 终态。
- 修复多轮追问覆盖原完成态记录、且继承旧步数导致第 0 步即被锁工具的问题；改为隔离 `followupChild` 状态与独立步数/工时计数。
- 修复设置页「留空」无效、保存失败后被下一次轮询回滚、点击「重试」丢失显式清空信号，以及轮询并发与卸载保存竞态。
- 修复最后一位取证专家「至少保留 1 位」徽标不可达的死代码，补齐徽标、轻抖拒绝反馈与减少动态效果下的色彩提示。
- 修复多张历史卡同时存在时追问聚焦落到首张卡、以及有运行中批次时历史卡误显示「重新发起」的问题。
- 修复空搜索框清除按钮半透明残留、工具胶囊截断缺省略号、浅色模式分段控件内凹槽与滚动背景、深色主按钮/完成节点对比度与 Markdown 引用块/`####` 标题渲染问题。
- 修复 `localStorage` 首次同步覆盖宿主配置、`maxStepsPerExpert` 与只读 20 步隐形夹紧不一致、清理过期文案与硬编码模型名。

- **架构分层与单一事实源治理**：后端重构为严格无环分层深模块（`lib/contracts.js` 纯同构领域契约 → `lib/config-store.js` & `lib/session-analytics.js` → `lib/prompts.js` & `lib/run-store.js` → `lib/expert-engine.js` → 薄适配层 `http-api.js` / `index.js`）；前端拆分为 `src/client/*` + `src/client/panel.css`，通过零外部依赖 `scripts/build-client.mjs`（ESM 严格校验、跨文件顶层标识符冲突检测、字节保真 `EP_CSS` 前置）确定性拼装为 `client.js`；引入机器强制架构门禁 `scripts/arch-check.mjs` 并接入 `npm test`、CI 与发布流水线。
- **彻底清理历史兼容层（Breaking）**：移除旧命令别名 `/argon`、旧触发词 `@argon` / `argon` 与旧工具名 `consult_argon_specialist`；移除 `normalizeConfig` 中仅配 `finalExpert` 时反推 `panelists` 的旧回退逻辑（以 `panelists` 为唯一阵容事实源）；移除 `/expert` 对 `panel`/`review`/`diagnose` 首词的隐式剥离与 `http-api.js` 内部转发重导出兼容层。

### Verified

- `npm test`：语法检查 + 机器架构门禁（`arch-check`）+ 84 个单测全部通过（覆盖契约、配置原子落盘与回滚、会话分析、提示词与触发、看门狗/O3 收口/多轮追问/状态存储、HTTP 信任围栏与 400/413 边界、DSH 模型目录校验、客户端存储与打包器冲突校验、中英词典完整性、流水线全链路）。
- `npm run audit:paths`、`npm run check:sanitize` 与 `npm pack --dry-run`：通过（0 hits，零 runtime/dev 依赖，22 文件）。
- Playwright + Chromium 实机交互与视觉巡检：空阵容、空目录、取证排序/锁定/搜索、保存失败防轮询回滚与重试、单/多/零会话绑定、运行中双锁与灾备、收尾安全聚焦与 Esc 焦点恢复、完成/降级/失败/收尾卡、多卡追问聚焦、键盘导航、断连恢复、深/浅色、1440/640/390px（0 横向溢出）、深浅色 WCAG AA 对比度（含主按钮与阶段完成节点）、减少动态效果、57 卡压测（57.5 fps / p95 16.8ms / CLS = 0）。

## [0.2.1] - 2026-11-29

### Fixed

- Release publishing now uses GitHub OIDC / npm Trusted Publishing: Node 24 plus
  pinned npm `11.20.0` (npm requires `>=11.5.1` and Node `>=22.14.0`), no
  `NODE_AUTH_TOKEN` / missing `NPM_TOKEN` secret. Avoid setup-node v4's token-based
  `.npmrc` generation by moving the explicit npm registry to the publish command. Retained
  `contents: write`, `id-token: write`, provenance,
  tag/version verification, syntax checks and tests.
  npm package settings must configure the trusted publisher for GitHub owner
  `veritaswiki`, repository `dsh-expert-panel`, workflow `release.yml` (no environment),
  with direct `npm publish` allowed.
  Reference: https://docs.npmjs.com/trusted-publishers/ . This external trust
  configuration and a real GitHub publish have not been verified or performed.
- The HTTP audit found **no standalone listener** in `http-api.js` or `index.js`,
  but did find an unguarded host `webServer.register` prefix at `/expert-panel`.
  Inject `connection` alongside `webServer`, and return its 401/403 rejection at
  the start of the handler, before parsing URLs, reading bodies or accessing data.
  The installed `dsh-client-connection/lib/index.js` method `requestRejection`
  delegates to `admit` for Host/Origin checks and authenticated live-Peer admission;
  `dsh-host-webserver/src/index.ts` dispatches custom handlers without that check.
- Replace the absent `sessions.refreshSubagents` call with the installed
  `sessions.refreshProjections(sessionId)` contract, retaining parent refresh deduplication.

### Verified

- Inspected DSH **0.2.2-rc.5**, installed under
  `/opt/homebrew/lib/node_modules/@deepseek-ai/dsh/`. All six declared client
  injections have version `0.2.2-rc.5` and built `lib/client.js` files in
  `node_modules/@deepseek-ai/`: `dsh-client-ui-sidebar`, `dsh-client-ui-layout`,
  `dsh-client-ui-conversation`, `dsh-client-ui-session`, `dsh-client-ui-workspace`,
  and `dsh-client-ui-model-selection`.
- Sidebar `src/client/index.ts` and `lib/client.js` retain `sidebar.panellist`;
  layout `src/client/index.ts` retains the keyed `main` slot.
  `dsh-api-session-controller/src/client/contract/sessions.ts` retains `sessions.list`,
  `binding`, `refresh`, and `refreshProjections`; the built controller has no
  `refreshSubagents`. Workspace `src/client/navigation.ts` retains
  `uiWorkspace.openSession(SessionTarget)`; these symbols also remain in the bundles.
- Model-selection `src/client/service.ts` registers `modelDirectories`;
  `src/client/catalog.ts` and the bundle retain `catalog.store`, `load` and `refresh`.
  The plugin's existing `modelDirectories.catalog` access still matches the JS
  shape, but `catalog` is TypeScript-private: this is not a public API guarantee.

### Changed

- Version `0.2.1`; engines: Node `>=20`, DSH `>=0.2.2-rc.1 <0.3.0`.
  Synchronized stale package-lock root version and engines; dependency records are unchanged.
- Added handler tests for 401/403 rejection before request/data access and admitted
  dispatch, plus a client parent-projection refresh regression test; no server is started.
- Local syntax checks and all 20 unit tests passed; release YAML parsed successfully.

### Validation limits

- Compatibility above is verified by installed-build inspection. Local syntax,
  unit-test and workflow-YAML checks do not establish a live DSH/browser integration
  or GitHub OIDC publish. The declared rc.1 lower bound and Node 20 runtime were
  not exercised; tests ran on local Node `v26.13.0` with npm `11.20.0`.

## [0.2.0] - 2026-11-11

### Changed

- **专家阵容改用宿主的模型目录**：设置页不再维护自己的模型清单，也不再要求手填 `provider` / `model`。终裁、取证、互审、日常主力四处统一读取宿主的 `modelDirectories` 服务——provider 显示名、模型名与可选推理档位全部来自宿主，分组下拉呈现。
- `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-model-selection`；`engines.dsh` 提升到 `>=0.2.2-rc.1`（该宿主包从这个版本起才有）。

### Removed

- `collectAvailableModels()` 与状态快照里的 `availableModels` 字段（自建候选清单）。
- 手填路由输入框、内置的默认模型种子、写死的推理档位。
- 仓库层面预置的任何 `provider` / `model`：未配置阵容时，工具、`/expert` 命令与 system prompt 三处都给出同一句配置引导，且不启动任何子会话。

### Compatibility

- 落盘结构保持 `{ provider, model, label?, reasoningEffort? }` 不变，已有配置无需迁移。

## [0.1.0] - 2026-11-11

First public release.

> Version note: earlier iterations used internal sequence numbers (the sections below). The public series restarts here at 0.1.0; internal numbers are not carried over.


All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows [SemVer](https://semver.org/).

## [Unreleased]

### Changed
- 不再内置任何默认阵容：`Config` 的 `finalExpert` / `workerModel` / `reviewer` 默认值与
  `client.js` 的种子模型清单全部清空，`cordis.patch.yml` 只保留纯行为开关。
  插件不再假设任何 provider / model，装好后由用户在设置页选。
- 未配置阵容时明确引导而不是用假默认：`/expert` 返回「去设置页配置阵容」文案、
  `consult_expert_panel` 抛同一句提示、system prompt 顶部注入同一警告，且不启动任何专家子会话。
- 灾备路由不再按具体 provider / model 字面量判断，改为「同 provider 的另一条路由 → 任意另一位取证专家」的路由比较。
- `maxStepsPerExpert` 在仓库 `cordis.patch.yml` 与 schema 之间统一为 `30`（此前 patch 写 `60`）。
- 设置页的模型选择改为复用宿主 `modelDirectories` 服务（`@deepseek-ai/dsh-client-ui-model-selection` 提供，
  与新会话窗口的模型选择同一份目录）：删掉插件自建的 provider/model 手填框、
  自建候选清单（Host 侧 `availableModels`）与写死的推理档位；推理档位改为只列该模型在目录里声明的档位。
  `package.json` 的 `dsh.client.inject` 增加该宿主客户端包。
  **磁盘格式不变**：仍是 `{ provider, model, label?, reasoningEffort? }`，已有配置无需迁移。
  该选择器需要宿主自带 `@deepseek-ai/dsh-client-ui-model-selection`，故 `engines.dsh` 提到 `>=0.2.2-rc.1`。

### Added
- `test/pipeline.test.mjs` 增加 5 个用例：空阵容下的工具 / 命令 / prompt 行为，以及「只配一位专家时该位兼终裁」。

## [5.0.0] - 2026-11-09

First public release. First-principles rewrite of the plugin.

### Added
- Three-stage review pipeline: **① independent evidence → ② cross-review → ③ arbiter verdict**.
- Hard wrap-up contract:
  - step-budget nudge at 60%, tool lock at 100%;
  - active-work-time budget with `timeBudgetLocked` at 70% (tool wait excluded);
  - automatic "wrap-up only" round when a run is aborted without prose;
  - `emptyConclusion` flag + reasoning fallback so a hand-off is never blank.
- Unforgeable telemetry ledger inlined into the dispatch.

### Changed
- Config surface reduced to 8 fields; parallel count now derives from `panelists.length`.
- Settings collapsed from 6 cards to 2.
- Endpoint surface reduced from 12 actions to 4.

### Removed
- Session supervision subsystem (heuristic per-turn audit, nightly digest, sidebar badge, macOS notifications, suggestion / expert-analysis / one-click-execute flows) — it monitored *global* session health, which is orthogonal to "does this summon solve the problem", and its `analyze` bypassed the approval gate while `act` wrote into other sessions.
- Shared-task DAG bookkeeping (`createExpertTeamTask` and friends) — pure accounting, no control flow.
- Team-board digest injected into the expert prompt — token noise.
- `takeover` and `summon` endpoints plus their UI entry points — backdoors around the conversation gate.
- Side modes: single-expert takeover and in-session model takeover.

## [4.2.0] - 2026-11-09

### Changed
- Minimal design system: 5 font sizes, 8 spacing steps, 3 radii, 4 accent colours, borderless cards.
- Fixed scroll container in the `main` slot.

## [4.1.0] - 2026-11-09

### Added
- Rule-based remediation suggestions for audit findings, on-demand expert analysis, one-click execute.

## [4.0.0] - 2026-11-09

### Changed
- Unified to a single multi-round review pipeline; removed `solo` / `final` / `direct_takeover` modes.

## [3.1.0] - 2026-11-08

### Added
- Session supervision: per-turn heuristic audit, sidebar badge, macOS notifications, nightly digest.

### Changed
- Moved the panel from the top bar to the sidebar (`order: 16`).

### Fixed
- Progress-aware watchdog replacing the wall-clock kill.
