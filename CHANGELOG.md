# Changelog

## [0.3.0] - 2026-12-01

### Changed

- **产品名统一为「DSH 专家团」**：界面、locale、README、CHANGELOG 与设置引导统一；包名/仓库保持 `dsh-expert-panel`。
- **运行页按一次评审聚合**：新增 `runGroups`，把 ① 并行取证 → ② 交叉互审 → ③ 终裁定稿折叠成一张流水线卡；历史记录按 `runId` 聚合，重启后仍可平铺回退。
- **实时预算可视化**：每位运行中的专家显示步数（60% 提示、100% 锁）与有效工时（70% 收口）双预算条；步数锁标「已锁定」、工时锁标「已收口」，正在执行的工具显示「收尾中」，运行中状态点改为品牌色。
- **路由灾备可见**：`runExpert` 用 append-only 的 `failoverHistory` 记录每次切换（含 source / target 角色）；连续灾备不会被覆盖，面板就地显示接替关系，指派单账本也会去重列出完整灾备链。
- **设置页重排为 ① 取证 → ② 互审 → ③ 终裁 → 日常主力 → 门禁与收口**；互审/终裁支持「跟随第一位取证专家」的自动语义；日常主力改为指派单的「交回主力」抬头。
- **自动保存成为唯一保存模型**：180ms 防抖、串行请求、序列守卫、保存状态胶囊（同步中 / 已同步 / 失败重试）；删除底部「立即保存」按钮。
- **动效系统**：4 个时长、3 条曲线、3 档位移；分段指示器滑动、阶段点呼吸、锁标入场、数值补间、复制成功交叉切换；尊重 `prefers-reduced-motion`。
- 版本 `0.3.0`；`maxStepsPerExpert` 允许 4–90，`expertTimeoutSeconds` 允许 60–3600，与设置页预设及 HTTP 校验一致。

### Added

- **真实 `POST /expert-panel/api/summon`**：面板可向在线会话发起 `/expert` 或 `ask`；会话不在线返回 409，不再把命令复制到剪贴板假装成功。
- **空阵容冷启动**：未配置时隐藏不可用的发起框，给出三步流程、模型目录状态与「选择专家阵容」；宿主模型目录为空时显示可重试的降级诊断。
- **断连状态**：宿主不可达时显示专门的「未连接到 DSH 宿主」状态与重连按钮，不再误报「未配置阵容」。
- **完成态就地操作**：裁决 / 轨迹 / 任务单三页签；Markdown 渲染（标题、列表、代码、表格）；复制完整指派单、打开终裁会话、按专家追问；追问输入自动聚焦，Enter 发送、Esc 取消。
- **收尾二次确认**：第一次点击变为确认条，4 秒自动复原，Esc 取消；全部收尾仅在有多个运行批次时出现。
- **可访问性**：语义化 checkbox/switch/tab、键盘操作、focus-visible、44px 触控区、`aria-live` 保存/复制状态、减少动态效果。

### Fixed

- 修复设置页「留空」无效：显式清空现在会原样送到宿主，`applySettingsPatch` 区分「字段未传」与「显式清空」。
- 修复最后一位取证专家被静默移除：现在显式禁用并提示「至少保留 1 位」。
- 修复 `localStorage` 首次同步覆盖宿主配置：宿主有阵容时以宿主为准，仅宿主为空且本地有阵容时迁移一次。
- 修复 `maxStepsPerExpert` 设置页可选 90 但 HTTP 只接受 ≤60 的不一致。
- 修复 CSS 悬空 `padding` 声明、悬空选择器逗号、浅色主题覆盖不完整、窄屏输入框 16px 防缩放、移动端横向溢出。
- 清理 `v5.0`、单专家、`solo`、`final`、接管、Superagent 等已删除概念；移除 `parseRunLabel` 里硬编码的 `Gemini 4 Argon（终裁）`。
- 修复 `inert`/折叠层导致的追问输入框无法聚焦：追问区改为独立挂载 + 入场动画。
- 修复运行聚合把失败/进行中的账本误报为完成：整体状态以 `run.status` 为准；阶段出现未恢复失败时显示「部分完成」。
- 修复「跟随第一位」只复制一次：改用持久化 auto 语义，阵容变化后终裁/互审自动跟随新的第一位，且非法清空 patch 不会改动配置。
- 修复连续灾备被覆盖少计：灾备改为 append-only 事件，source→target 链恢复后阶段仍可正确完成。

### Verified

- `npm test`：29 个用例全部通过（语法、流水线、设置清空、自动跟随、运行聚合、部分完成/灾备链、summon 信任围栏）。
- `npm run audit:paths` 与 `node scripts/sanitize-check.mjs`：通过。
- 浏览器 harness 实际交互：空阵容、运行中、预算锁定、失败、断连、深/浅色、390px 手机、减少动态效果、键盘切换、追问自动聚焦、收尾确认、设置自动保存。
- axe-core WCAG 2 A/AA：0 violations；桌面/移动无横向溢出。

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
