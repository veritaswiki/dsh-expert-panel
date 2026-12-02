# DSH 专家团 · dsh-expert-panel

**中文** | [English](README.en.md)

[![CI](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml/badge.svg)](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/dsh-expert-panel.svg)](https://www.npmjs.com/package/dsh-expert-panel)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/en/download)
[![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.2.2%2B-5b6cff.svg)](https://github.com/deepseek-ai/deepseek-harness)

> **主力模型卡住时，用一次受「硬性预算与收口契约」约束的跨模型对抗式评审，把未知盲区压成一份主力模型可直接执行的《裁决与后续工作部署指派单》。**

DSH 专家团是 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的插件。它不是“再问几个模型”，而是一条固定的三阶段流水线：多位专家并行取证、互审官逐条挑刺、终裁专家收口定稿。每次召唤都受步数与有效工时双重预算保护，保证拿到结论，而不是跑满预算后交白卷。

当前发布版本为 **0.3.0**；安装：`dsh plugin --profile web add dsh-expert-panel`。

![DSH 专家团运行页](assets/screenshots/overview.png)

## 目录

- [为什么需要它](#为什么需要它)
- [三阶段对抗式评审](#三阶段对抗式评审)
- [核心特性](#核心特性)
- [模型选择：只从 DSH 模型选择目录来](#模型选择只从-dsh-模型选择目录来)
- [安装](#安装)
- [配置](#配置)
- [使用](#使用)
- [HTTP API](#http-api)
- [架构](#架构)
- [开发与测试](#开发与测试)
- [兼容性与已知限制](#兼容性与已知限制)
- [许可证](#许可证)

## 为什么需要它

主力模型陷入僵局时，常见做法是“换个模型再问一遍”。但换模型只换了视角，没有换**对抗结构**：没有人负责推翻错误假设，没有人负责在预算耗尽前强制收口，也没有人把结论整理成可执行的任务单。

DSH 专家团把这件事做成一条可重复的流程：

- **多视角**：取证专家各自独立读代码、查证据，不共享彼此的中间结论；
- **真对抗**：互审官必须逐条核对、挑刺、推翻错误结论，再收敛出唯一方案；
- **硬收口**：步数、有效工时、零正文、路由失败都有明确的兜底路径；
- **可执行**：最终产出不是一段泛泛的建议，而是带优先级、验收标准与交回主力的指派单。

## 三阶段对抗式评审

| 阶段 | 谁执行 | 权限 | 产出 |
|---|---|---|---|
| **① 并行取证** | `panelists` 全部并行 | 只读 | 各自带代码行号的独立证据报告 |
| **② 交叉互审** | `reviewer` | 只读 | 逐条挑刺、推翻错误结论、收敛方案 |
| **③ 终裁定稿** | `finalExpert`（可关） | 可写 | 《裁决与后续工作部署指派单》 |

流程固定为：

```text
① 独立取证（N 位并行，只读）
        ↓
② 交叉互审（1 位，只读，强制不可跳过）
        ↓
③ 终裁定稿（1 位，可写，enableArbiter 控制）
        ↓
《裁决与后续工作部署指派单》
```

**没有**单专家、主会话原地接管等旁路模式。关闭 ③ 时只跑前两轮，互审结果直接作为最终指派单。

## 核心特性

### 硬性收口契约

这是本插件真正的差异点，不是“多模型”本身：

- **步数收口**：达到预算 60% 时注入「开始收口」提示；达到 100% 时工具 guard 锁死取证类工具；
- **时间收口**：有效工作时长（扣除工具等待）达到 70% 时置 `timeBudgetLocked` 并锁工具；
- **零正文不结案**：被中断且没有正式文本时，自动续跑一轮「只收口、不再取证」；
- **兜底**：仍无正文则回退最后推理摘要并标记 `emptyConclusion`，绝不留空白结案；
- **路由灾备**：某位专家在第 1 步就以 0 输出失败（鉴权、上游 403、流超时）时，自动换到另一位取证专家的路由继续；连续切换保留完整灾备链，面板就地显示「路由灾备 A → B」与原路由失败原因。

### 模型选择：只从 DSH 模型选择目录来

**仓库不预置任何 `provider` / `model`。** 装好后第一件事是去设置页选阵容。

- 设置页的专家下拉读取宿主 `modelDirectories` 服务（由 `@deepseek-ai/dsh-client-ui-model-selection` 提供）——和「新会话窗口」选模型是同一份目录、同一份 provider 显示名与推理档位；
- Host 侧在**每次保存配置**与**每次启动评审**前，都会用 DSH 的 `llm.listProviders()` / `listModels()` / `resolveModelInfo()` 校验每一条路由与推理档位；
- 未列出的模型、未列出的推理档位会被拒绝，不会写入配置，也不会启动任何专家；
- `/expert routes` 只打印 DSH 模型目录，并明确提示“不支持手填未列出的路由”；
- 宿主目录不可用时**失败关闭**：设置页显示降级提示与「重新加载模型目录」，不会退回手填。

这意味着所有可选模型——取证、互审、终裁、日常主力——都严格来自 DeepSeek Harness 的模型选择，而不是插件自己维护的列表。

### 双语界面

面板 UI 通过 DSH 的 `ctx.locale` 注册 `expert-panel` 命名空间，内置完整中文与英文词典：

- 跟随 DSH「设置 → 通用 → 语言」即时切换，无需刷新；
- `locale/zh.json` 与 `locale/en.json` 提供插件标题与描述；
- 设置页、运行页、追问、裁决/轨迹/任务单、空状态、错误提示、ARIA 标签全部走同一份词典。

### 动效与可访问性

一套语言，按状态变化设计：

- 4 个时长（90 / 160 / 240 / 360ms）+ 4 条曲线（`ease-out` / `ease-spring` / `ease-io` / `ease-exit`）+ 3 档位移（4 / 8 / 12px）；
- 只动合成层属性（`transform` / `opacity` / `clip-path`）：分段指示器与筛选共享下划线用 `clip-path` 滑动、骨架屏用 `translateX` 光扫、锚点跳转用 `::after` 合成环、高度过渡用 `grid-template-rows: 0fr ↔ 1fr`、进度条用 `scaleX`；
- 数值用直接 DOM 写入的 `requestAnimationFrame` 补间 + `tabular-nums`，零 React 帧重渲染且中途变更可无缝衔接；
- 长列表采用懒挂载折叠层、卡片/Markdown 记忆化与 20 条渐进展开；
- 尊重 `prefers-reduced-motion`：去掉位移、呼吸、光扫、抖动与插值，只保留清晰的状态色与文案切换；
- 深浅色（全语义色、主按钮与完成节点均达 WCAG AA 对比度）、390px 手机、窄窗与宽屏均实测无横向溢出。

## 安装

### 方式 A：让 Agent 用 `plugin_manager` 安装（推荐）

在 DSH 里对 Agent 说「装 `dsh-expert-panel`」，它会调 `plugin_manager`：

- `action: "install_bundle"`，`target` 填安装 spec：`github:veritaswiki/dsh-expert-panel`，或本地 `file:/abs/path/to/dsh-expert-panel`；
- 装完 `action: "set_bundle"` 启用。

### 方式 B：从源码挂到 profile

```bash
git clone https://github.com/veritaswiki/dsh-expert-panel.git
cd dsh-expert-panel
dsh plugin --profile web add .
```

### 方式 C：npm 包

```bash
dsh plugin --profile web add dsh-expert-panel
```

> npm 包版本为 `dsh-expert-panel@0.3.0`；如果 registry 尚未同步，可先用上面的 GitHub spec 或本地路径。

### 手动组合

在 profile 的 `cordis.patch.yml` 里以 `- insert:` 行挂载：

```yaml
- insert:
    - id: expert-panel
      name: 'dsh-expert-panel'
```

- `client.js` 改动：刷新页面即可；
- Host 侧改动：由 loader 热重载生效，必要时重启桌面端。

### 安装后第一步

打开「设置 → DSH 专家团 → 设置」，用模型下拉（宿主模型目录）至少选一位取证专家；终裁 / 互审 / 日常主力三处同理。没配之前 `/expert` 只会回一句「还没有配置阵容」，不会调用任何模型。只想先看目录可以执行 `/expert routes`。

> npm 包版本为 `dsh-expert-panel@0.3.0`；如果 registry 尚未同步，可先用 GitHub spec 或本地路径。

## 配置

`index.js` 的 `Config`（Schemastery）里只有这 8 个键，全部在 `设置 → DSH 专家团 → 设置` 里可改。

| 字段 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `finalExpert` | `{ label, provider, model, reasoningEffort? }` | 空（未配置） | ③ 终裁专家；留空时自动由第一位取证专家承担 |
| `panelists` | 同上对象的数组 | `[]` | ① 并行取证专家；并行数 = 本数组长度（单一事实源） |
| `reviewer` | 同上对象的可选对象 | 空 | ② 互审官；留空取第一位取证专家 |
| `enableArbiter` | boolean | `true` | 是否启用 ③ 终裁；关掉只跑前两轮 |
| `workerModel` | 同上对象的可选对象 | 空（未配置） | 指派单的「交回主力」目标；不影响流水线 |
| `requireApproval` | boolean | `true` | 模型主动申请时是否弹确认卡；用户自己 `/expert` 不弹 |
| `maxStepsPerExpert` | number（4–90，步长 1） | `30` | 单次专家最大步数预算，到限强制收尾 |
| `expertTimeoutSeconds` | number（60–3600，步长 1） | `1800` | 单次有效工作时长上限（秒，不含工具等待） |

`reasoningEffort` 也必须来自该模型在 DSH 目录里声明的推理档位；不支持的档位会被 Host 拒绝。

## 使用

### 自然语言 / @提及

在对话里直接说「@专家 帮我看看这个卡点」，或让主力模型在确实卡住时调用 `consult_expert_panel` 工具。

### 斜杠命令

| 命令 | 作用 |
|---|---|
| `/expert <问题描述>` | 发起一次三阶段评审（默认带终裁） |
| `/expert ask <专家代号\|last> <问题>` | 向本会话已召集的专家发起第 2+ 轮追问 |
| `/expert routes` | 列出 DSH 模型选择目录中的真实路由与推理档位 |
| `/expert status` | 查看阵容、本会话统计与驻留专家 |
| `/expert <问题> --fork` | 让专家继承本会话完整历史 |

### 面板

- **空阵容冷启动**：不显示无法工作的发起框；直接给出三步流程、模型目录状态与「选择专家阵容」主按钮。
- **发起评审**：描述卡点后点「发起评审」，或直接在对话里说「@专家 帮我看看」。面板通过宿主 `summon` 端点真实启动当前会话的 `/expert`，不会把命令复制到剪贴板假装成功。
- **一次评审 = 一张流水线卡**：① 并行取证 → ② 交叉互审 → ③ 终裁定稿，阶段状态、专家数与灾备数一眼可见。
- **实时预算**：每位运行中的专家都有「步数」与「有效工时」两条预算条；60% 刻度提示收口，70% 工时锁、100% 步数锁以琥珀色 + 锁图标呈现。
- **完成态**：默认前置《裁决与后续工作部署指派单》摘要；展开后可切换「裁决 / 轨迹 / 任务单」，就地复制、打开终裁会话、向指定专家追问。
- **追问**：输入框自动聚焦，Enter 发送、Esc 取消；发送中锁定，失败保留内容并提示重试。
- **收尾**：运行中可提前收尾；第一次点击变为确认条并默认聚焦「取消」，4.2 秒内不确认自动复原，Esc 可取消并恢复焦点。

## HTTP API

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/expert-panel/api/state` | 运行记录 + `runGroups` + 配置 |
| POST/PUT | `/expert-panel/api/config` | 保存配置（先经 DSH 模型目录校验；支持显式清空专家位） |
| GET | `/expert-panel/api/detail?childId=` | 子会话工具轨迹 |
| POST | `/expert-panel/api/stop` | 中断专家 |
| POST | `/expert-panel/api/summon` | 从面板向在线会话发起 `/expert` 或 `ask`（会话不在线时返回 409，不假装成功） |

所有路由都先经过宿主 `connection.requestRejection` 的 401/403 信任围栏。配置写入在落盘前校验模型目录；目录不可用返回 503，未列出的路由返回 400。

## 架构

代码库采用分层无环架构，`scripts/arch-check.mjs` 在 `npm test` 与 CI 中自动防回归：

```text
L0  lib/contracts.js              纯同构领域契约（零 Node / DOM 依赖）
L1  lib/config-store.js           持久化配置
    lib/session-analytics.js      会话取证摘要
L2  lib/model-catalog.js          DSH 模型目录镜像与路由校验
    lib/prompts.js                提示词与指派单
    lib/run-store.js              运行记录与快照
L3  lib/expert-engine.js          三阶段引擎、预算、灾备
L4  http-api.js                   HTTP 面（信任围栏 + 目录校验）
L5  index.js                      插件装配、工具、命令、system prompt
```

前端源码拆分在 `src/client/*` + `src/client/panel.css`，由 `scripts/build-client.mjs` 确定性拼装为 `client.js`（零外部依赖）：

```text
C1  src/client/i18n.js             DSH locale 字典与 t()
C2  src/client/host.js             宿主服务、模型目录、轮询
    src/client/ui-kit.js           基础组件、动效、格式化
C3  src/client/settings-view.js     设置页
    src/client/monitor-view.js     运行页
C4  src/client/app.js              面板装配与 slot 注册
```

`lib/contracts.js` 是单一事实源：阶段、状态、预算阈值、标签前缀、配置归一化都在这里；前端与 Host 共用，避免两套规则漂移。

## 开发与测试

```bash
npm install
npm run build:client  # 修改 lib/contracts.js 或 src/client/* 后重生成 client.js
npm test              # 语法检查 + 架构门禁 (arch-check) + 84 个契约/引擎/存储/HTTP/前端/i18n 单测
npm run audit:paths   # 本地绝对路径门禁
npm run check:sanitize
```

UI 验证使用本地浏览器 harness（真实 `client.js` + 模拟宿主接口）与 Chromium，覆盖空阵容、空目录、设置同步与失败重试、运行中双锁与灾备、收尾二次确认、完成/降级/失败/收尾卡、多卡追问、断连恢复、键盘导航、深浅色 WCAG AA 对比度计算、390px 手机、减少动态效果，以及 57 卡滚动/切换压测（本地 scratch harness，不随包发布）。

## 兼容性与已知限制

- **需要 DSH >= 0.2.2-rc.1**：设置页依赖宿主 `@deepseek-ai/dsh-client-ui-model-selection`；`engines.dsh` 已声明 `<0.3.0`。
- **需要外部模型可用。** 三个阶段全部跑在你从 DSH 模型目录选中的路由上，插件不做本地推理。某位专家在第 1 步就以 0 输出失败时，会自动切换到备用路由继续（最多连续切换 4 跳且不重复已试路由）；备用路由全部失败该阶段才判失败。
- **每次召唤有真实成本。** 一次多轮评审 = N 位取证专家 + 1 位互审官（`enableArbiter` 打开时再加 1 位终裁），每位都按 `maxStepsPerExpert` 跑预算，按所选模型实际计费。
- **跨模型延迟明显。** 流程是「并行取证 → 串行互审 → 终裁」，端到端通常要几十秒到几分钟；到步数 / 时间预算上限会被强制收口，拿到的是阶段性结论。
- **不替代 diff 级代码评审。** 它产出的是根因裁决与《裁决与后续工作部署指派单》，不是逐行 patch 审阅；落地改动仍须由人或主力模型逐行核对。
- **模型目录不可用时失败关闭。** 设置页显示降级提示与「重新加载模型目录」，不会退回手填；已保存但当前目录里不存在的路由会被标记为失效，必须重新选择后才能保存或运行。
- **必须自己配阵容，插件不预置模型。** `panelists` 留空时，`/expert` 会直接返回「去设置页配置阵容」的提示、`consult_expert_panel` 抛同一句提示、system prompt 顶部也会注入同样的警告。只配一位取证专家时，这一位同时充当取证 / 互审 / 终裁。

## 许可证

MIT
