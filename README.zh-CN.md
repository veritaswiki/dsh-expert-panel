# DSH 专家团

[English](README.md) | **简体中文**

[![CI](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml/badge.svg)](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/dsh-expert-panel.svg)](https://www.npmjs.com/package/dsh-expert-panel)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/en/download)
[![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.2.2%2B-5b6cff.svg)](https://github.com/deepseek-ai/deepseek-harness)

> **主力模型卡住时，用一次受硬性预算与收口契约约束的跨模型对抗式评审，把未知盲区压成一份主力模型可以直接执行的《裁决与后续工作部署指派单》。**

DSH 专家团是 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的插件。它不是“再问几个模型”，而是一条固定的三阶段流水线：多位专家并行取证，互审官逐条挑刺，终裁专家收口定稿。步数与有效工时双重预算保证每次召唤都能拿到结论，而不是跑满预算后交白卷。

当前版本为 **0.3.0**。安装：`dsh plugin --profile web add dsh-expert-panel`。

[文档站](https://veritaswiki.github.io/dsh-expert-panel/) · [npm](https://www.npmjs.com/package/dsh-expert-panel) · [Release](https://github.com/veritaswiki/dsh-expert-panel/releases)

![DSH 专家团运行页](assets/screenshots/overview.zh.png)

## 目录

- [为什么需要它](#为什么需要它)
- [三阶段流水线](#三阶段流水线)
- [收口契约](#收口契约)
- [模型选择](#模型选择)
- [安装](#安装)
- [配置](#配置)
- [使用](#使用)
- [HTTP API](#http-api)
- [架构](#架构)
- [国际化](#国际化)
- [开发与测试](#开发与测试)
- [故障排查](#故障排查)
- [兼容性与已知限制](#兼容性与已知限制)
- [贡献与安全](#贡献与安全)
- [许可证](#许可证)

## 为什么需要它

主力模型陷入僵局时，换一个模型只能换视角，换不来**对抗结构**：没有人负责推翻错误假设，没有人负责在预算耗尽前强制收口，也没有人把结论整理成可执行的任务单。

DSH 专家团把这件事做成一条可重复的流程：

- **独立取证**：每位取证专家各自读代码、查证据，不共享彼此的中间结论。
- **真交叉互审**：互审官逐条核对、挑刺、推翻错误结论，再收敛出唯一方案。
- **硬性收口**：步数、有效工时、零正文、路由失败都有明确的兜底路径。
- **可执行产出**：最终结果不是泛泛的建议，而是带优先级、验收标准与交回主力模型的指派单。

## 三阶段流水线

| 阶段 | 执行者 | 权限 | 产出 |
|---|---|---|---|
| **① 并行取证** | `panelists` 中全部已配置专家，并行执行 | 只读 | 带文件与行号的独立证据报告 |
| **② 交叉互审** | `reviewer` | 只读，强制开启 | 逐条挑刺、推翻错误结论、收敛方案 |
| **③ 终裁定稿** | `finalExpert` | 可写 | 裁决与后续工作部署指派单 |

```text
① 独立取证（N 位专家并行，只读）
        ↓
② 交叉互审（1 位互审官，只读，强制）
        ↓
③ 终裁定稿（1 位终裁，可写，由 enableArbiter 控制）
        ↓
裁决与工作部署指派单
```

没有单专家模式，也没有主会话原地接管模式。`enableArbiter` 为 `false` 时只跑前两轮，互审结果直接作为最终指派单。

阶段 ①、② 在工具层强制只读：`write`、`edit`、`create_worktree` 会在子代理上被拒绝，而不是只靠提示词劝阻。阶段 ③ 可以写入，其指派单会送回召唤专家团的那个会话。

## 收口契约

收口契约由代码强制执行，不依赖提示词自觉。这是本插件与普通“多模型群聊”的核心区别。

| 保护机制 | 触发条件 | 行为 |
|---|---|---|
| 步数提醒 | `maxStepsPerExpert` 的 60%（至少 3 步） | 注入“开始收口”提示 |
| 步数锁定 | `maxStepsPerExpert` 的 100% | 子代理工具守卫锁死取证类工具 |
| 有效工时锁定 | `expertTimeoutSeconds` 的 70%，不含工具等待 | 置 `timeBudgetLocked` 并锁定工具 |
| 零正文续跑 | 运行结束但没有正式正文 | 自动续跑一轮“只收口、不再取证” |
| 最终兜底 | 仍无正文 | 回退最后推理摘要并标记 `emptyConclusion`，绝不留空白结案 |
| 路由灾备 | 专家在前两步内以 0 输出失败 | 切换到未尝试过的取证路由，优先同 provider；最多连续 4 跳，不重复已试路由 |

灾备链会在面板中显示为 `路由灾备 A → B`，并保留原路由失败原因；指派单账本也会列出完整灾备链。只有所有备用路由都失败时，该阶段才判定失败。

## 模型选择

**仓库不预置任何 `provider` / `model`。** 安装后的第一件事是在设置页选阵容。

所有可选模型与推理档位都来自 DSH 自己的模型选择：

- 设置页下拉读取宿主 `modelDirectories` 服务（由 `@deepseek-ai/dsh-client-ui-model-selection` 提供），与“新会话窗口”选模型使用同一份目录、同一份 provider 显示名与推理档位。
- Host 侧在**每次保存配置**时，都会用 DSH 的 `llm.listProviders()` / `listModels()` / `resolveModelInfo()` 校验每一条路由与推理档位。`consult_expert_panel` 工具在启动评审前会再次校验已保存的阵容。
- 未列出的模型、未列出的推理档位会在保存时和工具启动前的校验中被拒绝；设置页无法把它们写入配置。
- `/expert routes` 只打印 DSH 模型目录，并明确提示不支持手填未列出的路由。
- 宿主目录不可用时**失败关闭**：设置页显示降级提示与「重新加载模型目录」，不会退回手填。保存配置返回 `503`，未列出的路由返回 `400`。

设置页是唯一受支持的写入路径，因此 `/expert` 与面板召唤使用的是保存时已经校验过的阵容。手改配置文件不在支持范围内；下一次保存配置或 `consult_expert_panel` 运行会重新校验。

取证、互审、终裁、日常主力全部适用。插件不维护第二份模型清单。

## 安装

**环境要求：** DSH `>=0.2.2-rc.1 <0.3.0`，Node.js `>=20`。

### 方式 A：npm 包

```bash
dsh plugin --profile web add dsh-expert-panel
```

npm 包版本为 `0.3.0`。如果 registry 镜像尚未同步，请使用下面的固定 GitHub ref 或本地路径。

### 方式 B：固定 GitHub ref

```bash
dsh plugin --profile web add 'github:veritaswiki/dsh-expert-panel#v0.3.0'
```

tag 固定到 0.3.0 的源码，是 npm 镜像滞后时最可复现的安装方式。

### 方式 C：用 `plugin_manager` 安装

在 DSH 里让 Agent 安装 `dsh-expert-panel`，它会调用 `plugin_manager`：

- `action: "install_bundle"`，`target` 填 `github:veritaswiki/dsh-expert-panel#v0.3.0`，或本地 `file:/absolute/path/to/dsh-expert-panel`；
- 再执行 `action: "set_bundle"` 启用。

### 方式 D：从源码挂载

```bash
git clone https://github.com/veritaswiki/dsh-expert-panel.git
cd dsh-expert-panel
dsh plugin --profile web add .
```

### 手动组合

在 profile 的 `cordis.patch.yml` 里插入：

```yaml
- insert:
    - id: expert-panel
      name: 'dsh-expert-panel'
```

- `client.js` 改动：刷新页面即可。
- Host 侧改动：由 loader 热重载；必要时重启桌面端。

### 安装后的第一步

打开「设置 → DSH 专家团 → 设置」，从模型下拉中至少选择一位取证专家。终裁、互审、日常主力按需选择。未配置阵容时，`/expert` 只返回“还没有配置阵容”的提示，不会调用任何模型。想先查看目录，可以执行 `/expert routes`。

## 配置

`index.js` 的 `Config`（Schemastery）只有 8 个键，全部可在「设置 → DSH 专家团 → 设置」中修改。

| 键 | 类型 | 默认值 | 约束与行为 |
|---|---|---|---|
| `finalExpert` | `{ label?, provider, model, reasoningEffort? }` | 未配置 | ③ 终裁专家；留空时由第一位取证专家承担 |
| `panelists` | 上述对象的数组 | `[]` | ① 取证专家；并行数等于数组长度；至少配置一位才能运行 |
| `reviewer` | `{ label?, provider, model, reasoningEffort? }` | 未配置 | ② 互审官；留空时由第一位取证专家承担 |
| `enableArbiter` | boolean | `true` | 是否启用 ③ 终裁；为 `false` 时只跑前两轮 |
| `workerModel` | `{ label?, provider, model, reasoningEffort? }` | 未配置 | 指派单中“交回主力”的目标；不影响流水线执行 |
| `requireApproval` | boolean | `true` | 模型主动申请时是否弹确认卡；用户自己发起的 `/expert` 不弹。确认卡 240 秒超时 |
| `maxStepsPerExpert` | integer | `30` | 范围 `4–90`，步长 `1`；单次专家步数预算，到限强制收尾 |
| `expertTimeoutSeconds` | integer | `1800` | 范围 `60–3600`，步长 `1`；单次有效工作时长上限（秒，不含工具等待） |

`reasoningEffort` 必须是该模型在 DSH 目录中声明的档位；不支持的档位会被 Host 拒绝。

配置持久化到 `~/.dsh/state/expert-panel-settings.json`（设置 `DSH_HOME` 时为 `$DSH_HOME/state/expert-panel-settings.json`）。文件只包含非敏感配置。

## 使用

### 自然语言与 @提及

在对话里直接说「@专家 帮我看看这个卡点」，或让主力模型在确实卡住时调用 `consult_expert_panel` 工具。该工具只有一条流水线，没有 mode / tier 参数。

工具必填参数：

| 参数 | 用途 |
|---|---|
| `category` | `stuck_bug`、`architecture`、`multimodal_ui`、`algorithm_security`、`red_team_review` 之一 |
| `problem_summary` | 自包含的卡点描述，包含准确报错 |
| `attempted_steps` | 已经尝试过什么，以及为什么没有结论 |

可选参数包括 `relevant_files`、`note`、`expected_deliverable`，以及追问用的 `followup_target` / `followup_question`。

### 斜杠命令

| 命令 | 作用 |
|---|---|
| `/expert <问题描述>` | 发起三阶段评审，默认带终裁 |
| `/expert ask <专家代号\|last> <问题>` | 向本会话已召集的专家发起第 2+ 轮追问 |
| `/expert routes` | 列出 DSH 模型目录中的真实路由与推理档位 |
| `/expert status` | 查看阵容、本会话统计与驻留专家 |
| `/expert <问题描述> --fork` | 让专家继承本会话完整历史 |

### 面板

- **空阵容冷启动**：隐藏无法工作的发起框，直接展示三步流程、模型目录状态与「选择专家阵容」主按钮。
- **发起评审**：描述卡点后点「发起评审」，或在对话里说「@专家 帮我看看」。面板通过宿主 `summon` 端点真实启动当前会话的 `/expert`，不会把命令复制到剪贴板假装成功。
- **一次评审一张流水线卡**：① → ② → ③、专家数与灾备数一眼可见。
- **实时预算**：每位运行中的专家都有步数与有效工时两条预算条；60% 提示收口，70% 工时锁与 100% 步数锁以琥珀色加锁图标呈现。
- **完成态**：默认前置裁决与指派单摘要；展开后可切换「裁决 / 轨迹 / 任务单」，就地复制、打开终裁会话，或向指定专家追问。
- **追问**：输入框自动聚焦；Enter 发送，Esc 取消。发送中锁定；失败保留内容并提示重试。
- **收尾**：运行中可提前收尾。第一次点击变为确认条并默认聚焦「取消」，4.2 秒内不确认自动复原；Esc 取消并恢复焦点。

## HTTP API

所有路由位于 `/expert-panel/api/` 下。每个请求先经过宿主 `connection.requestRejection` 信任围栏；被拒绝时在读取 URL、方法、请求体或宿主状态之前返回 `401` 或 `403`。

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/expert-panel/api/state` | 运行记录、`runGroups` 与配置 |
| `POST` / `PUT` | `/expert-panel/api/config` | 先经 DSH 模型目录校验，再保存配置；支持显式清空专家位 |
| `GET` | `/expert-panel/api/detail?childId=` | 子会话工具轨迹 |
| `POST` | `/expert-panel/api/stop` | 中断运行中的专家 |
| `POST` | `/expert-panel/api/summon` | 从面板向在线会话发起 `/expert` 或 `ask` |

补充行为：

- 请求体上限 64 KB，必须是合法 JSON；超限返回 `413`，格式错误返回 `400`。
- `childId` 在使用前会做路径穿越校验。
- 模型目录不可用返回 `503`；未列出的路由或推理档位返回 `400`。
- `summon` 在目标会话离线时返回 `409`，不会假装成功；宿主未注册 `/expert` 命令处理器时返回 `501`。

## 架构

代码库采用分层无环架构，由 `scripts/arch-check.mjs` 在 `npm test` 与 CI 中自动防回归：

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

前端源码拆分在 `src/client/*` 与 `src/client/panel.css`，由 `scripts/build-client.mjs` 确定性拼装为 `client.js`，不依赖外部构建工具：

```text
C1  src/client/i18n.js            DSH locale 字典与 t()
C2  src/client/host.js            宿主服务、模型目录、轮询
    src/client/ui-kit.js          基础组件、动效、格式化
C3  src/client/settings-view.js   设置页
    src/client/monitor-view.js    运行页
C4  src/client/app.js             面板装配与 slot 注册
```

`lib/contracts.js` 是单一事实源：阶段、状态、预算阈值、标签前缀、灾备规则、配置归一化都在这里，由 Host 与浏览器共用，避免两套规则漂移。

## 国际化

面板通过 DSH 的 `ctx.locale` 注册 `expert-panel` 命名空间，内置完整的英文与简体中文词典：

- 跟随「设置 → 通用 → 语言」即时切换，无需刷新。
- `locale/en.json` 与 `locale/zh.json` 提供插件标题与描述。
- 设置页、运行卡、追问、裁决/轨迹/任务单、空状态、错误与 ARIA 标签全部走同一份词典。

文档以英文为默认：

- `README.md` 是权威英文文档，`README.zh-CN.md` 是简体中文版。
- GitHub Pages 默认英文，提供 `EN / 中文` 切换；`?lang=zh` 可直接打开中文；用户主动切换后会记住选择。

## 开发与测试

```bash
npm install
npm run build:client  # 修改 lib/contracts.js 或 src/client/* 后重新生成 client.js
npm test              # 语法检查 + 架构门禁（arch-check）+ 84 个单测
npm run check:arch    # 架构与 bundle 新鲜度门禁
npm run audit:paths   # 本地绝对路径门禁
npm run check:sanitize
npm pack --dry-run    # 检查发布文件集
```

`npm test` 覆盖契约、配置持久化、会话分析、提示词、运行记录、三阶段引擎、HTTP 信任围栏、模型目录校验、客户端存储与打包、i18n 词典以及完整流水线。CI 在 Node 20 与 Node 22 上运行。

包本身没有 runtime / dev 依赖；`@deepseek-ai/schemastery` 是由 DSH 提供的 peer dependency。`client.js` 是生成文件，不要直接编辑。

## 故障排查

### `/expert` 提示还没有配置阵容

打开「设置 → DSH 专家团 → 设置」，至少选择一位取证专家。插件不预置任何模型。可先执行 `/expert routes` 查看目录。

### 模型目录不可用，或已保存的路由被拒绝

Host 无法读取 DSH 模型目录。检查 DSH 中的 provider 与模型凭据，然后回到插件设置点「重新加载模型目录」。保存配置返回 `503` 表示目录不可用；返回 `400` 表示所选模型或推理档位不在目录中。设置页没有手填路由入口；手改配置文件会在下一次保存配置或 `consult_expert_panel` 运行时重新校验。

### `summon` 返回 `409`

目标会话不在线。打开该会话后重试，或直接在对话里输入 `/expert`。面板不会为离线会话排队命令。

### 运行以空结论结束

运行在产出正式正文前触发了预算或中断。面板会回退最后推理摘要并标记 `emptyConclusion`；打开「轨迹」页签查看取证过程。可以缩小问题范围、提高 `maxStepsPerExpert` 或 `expertTimeoutSeconds`，或换一套阵容重试。

### npm 装到旧版本

部分 registry 镜像同步滞后。改用固定 GitHub ref：

```bash
dsh plugin --profile web add 'github:veritaswiki/dsh-expert-panel#v0.3.0'
```

### DSH 加载插件时报错

检查版本契约：DSH `>=0.2.2-rc.1 <0.3.0`，Node.js `>=20`。设置页依赖宿主 `@deepseek-ai/dsh-client-ui-model-selection`。

## 兼容性与已知限制

- **需要 DSH `>=0.2.2-rc.1 <0.3.0`。** 设置页依赖宿主 `@deepseek-ai/dsh-client-ui-model-selection`。
- **需要外部模型可用。** 三个阶段全部跑在从 DSH 目录选中的路由上，插件不做本地推理。
- **每次召唤都有真实成本。** 一次评审 = N 位取证专家 + 1 位互审官（启用终裁时再加 1 位终裁），每位都按自己的步数预算运行，并按所选模型实际计费。
- **跨模型延迟明显。** 流程是并行取证 → 串行互审 → 终裁，端到端通常要几十秒到几分钟；到预算上限会被强制收口，拿到的是阶段性结论。
- **不替代逐行 diff 评审。** 它产出根因裁决与工作部署指派单，不是逐行 patch 审阅；落地改动仍须由人或主力模型逐行核对。
- **模型目录不可用时失败关闭。** 已保存但当前目录中不存在的路由会被标记为失效，必须重新选择后才能保存或运行。
- **必须自己配置阵容。** `panelists` 为空时，`/expert` 返回配置提示，`consult_expert_panel` 抛出同一句提示，system prompt 顶部也带同样警告。只配置一位取证专家时，这一位同时承担取证、互审与终裁。

## 贡献与安全

架构边界与提交前检查见 [CONTRIBUTING.md](CONTRIBUTING.md)。如果发现安全不变量可被绕过，请按 [SECURITY.md](SECURITY.md) 通过私有安全公告报告。

## 许可证

MIT
