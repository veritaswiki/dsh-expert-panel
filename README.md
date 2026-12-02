# DSH 专家团 v0.3 · dsh-expert-panel

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/en/download)

> 包名与仓库保持 `dsh-expert-panel`；界面、locale、README 与文档中文名统一为「DSH 专家团」。

## 一、一句话公理

> **只在主力模型陷入僵局时，用一次受「硬性预算与收口契约」约束的跨模型对抗式评审，把未知盲区压成一份主力模型可直接执行的《裁决与后续工作部署指派单》。**

这条公理里唯一不可去掉的不是「多模型」，而是 **硬性收口契约** —— 它保证每次召唤都能拿到结论，而不是跑满预算后交白卷。

## 二、唯一流程

| 阶段 | 谁执行 | 权限 | 产出 |
|---|---|---|---|
| **① 并行取证** | `panelists` 全部并行 | 只读 | 各自带代码行号的独立证据报告 |
| **② 交叉互审** | `reviewer` | 只读 | 逐条挑刺、推翻错误结论、收敛方案 |
| **③ 终裁定稿** | `finalExpert`（可关） | 可写 | 《裁决与后续工作部署指派单》 |

② 强制不可跳过；③ 由 `enableArbiter` 控制。

**没有**单专家 / 主会话原地接管等旁路模式。

## 三、硬性收口契约（本插件的真正差异点）

- **步数收口**：达预算 60% 时注入「开始收口」提示；达 100% 时工具 guard 锁死取证类工具；
- **时间收口**：有效工作时长（扣除工具等待）达 70% 时置 `timeBudgetLocked` 并锁工具；
- **零正文不结案**：被中断且无正式文本时自动续跑一轮「只收口、不再取证」；
- **兜底**：仍无正文则回退最后推理摘要并标记 `emptyConclusion`，绝不留空白结案；
- **路由灾备**：某位专家在第 1 步就以 0 输出失败（鉴权、上游 403、流超时）时，自动换到另一位取证专家的路由继续；连续切换会保留完整灾备链，面板就地显示「路由灾备 A → B」与原路由失败原因。

## 四、界面

### 运行页

- **空阵容冷启动**：不显示无法工作的发起框；直接给出三步流程、模型目录状态与「选择专家阵容」主按钮。
- **发起评审**：描述卡点后点「发起评审」，或直接在对话里说「@专家 帮我看看」。面板通过宿主 `summon` 端点真实启动当前会话的 `/expert`，不再把命令复制到剪贴板假装成功。
- **一次评审 = 一张流水线卡**：① 并行取证 → ② 交叉互审 → ③ 终裁定稿，阶段状态（完成 / 部分完成 / 失败）、专家数与灾备数一眼可见。
- **实时预算**：每位运行中的专家都有「步数」与「有效工时」两条预算条；60% 刻度提示收口，70% 工时锁、100% 步数锁以琥珀色 + 锁图标呈现，并给出「正在收口」的单行说明。
- **完成态**：默认前置《裁决与后续工作部署指派单》摘要；展开后可切换「裁决 / 轨迹 / 任务单」，就地复制、打开终裁会话、向指定专家追问。
- **追问**：输入框自动聚焦，Enter 发送、Esc 取消；发送中锁定，失败保留内容并提示重试。
- **收尾**：运行中可提前收尾；第一次点击变为确认条并默认聚焦「取消」，4.2 秒内不确认自动复原，Esc 可取消并恢复焦点。
- **范围**：本会话 / 全部工作区；统计行只保留评审次数、步数、Token 与灾备次数。

### 设置页

严格按流水线顺序排列：

1. **① 取证阵容**：宿主模型目录分组列表；整行可点、键盘可用、44px 触控区；支持点 `↑` 调整 #1 优先级；最后 1 位显式提示「至少保留 1 位」并在误点时给出轻抖与色彩拒绝反馈。
2. **② 交叉互审**：默认「跟随第一位取证专家」，也可指定模型与推理档位。
3. **③ 终裁定稿**：独立开关；关闭后只跑前两轮，互审结果直接作为最终指派单。
4. **日常主力（可选）**：只影响指派单的「交回主力」抬头，不改变流水线执行。
5. **门禁与收口**：人工确认开关；步数 20/30/45/60/90 与有效工时 10/15/20/30/45 分钟预设；60% / 70% / 100% 阈值可视化。

**自动保存是唯一保存模型**：改动 180ms 防抖后提交，右上角状态胶囊显示「改动自动保存 → 正在同步… → 已同步 · HH:mm → 同步失败 · 重试」。没有第二个「立即保存」按钮。

### 动效

一套语言，按状态变化设计：

- 4 个时长（90 / 160 / 240 / 360ms）+ 4 条曲线（`ease-out` / `ease-spring` / `ease-io` / `ease-exit`）+ 3 档位移（4 / 8 / 12px）；
- 只动合成层属性（`transform` / `opacity` / `clip-path`）：分段指示器与筛选共享下划线均用 `clip-path` 滑动、骨架屏用 `translateX` 光扫、锚点跳转用 `::after` 合成环、高度过渡用 `grid-template-rows: 0fr ↔ 1fr`、进度条用 `scaleX`；
- 数值用直接 DOM 写入的 `requestAnimationFrame` 补间 + `tabular-nums`，零 React 帧重渲染且中途变更可无缝衔接；
- 长列表采用懒挂载折叠层、卡片/Markdown 记忆化与 20 条渐进展开，实测 57 卡压测零布局抖动（CLS = 0）且稳定流畅；
- 尊重 `prefers-reduced-motion`：去掉位移、呼吸、光扫、抖动与插值，只保留清晰的状态色与文案切换；
- 深浅色（全语义色、主按钮与完成节点均达 WCAG AA 对比度）、390px 手机、窄窗与宽屏均实测无横向溢出。

## 五、8 个配置项

`index.js` 的 `Config`（Schemastery）里只有这 8 个键，全部在 `设置 → DSH 专家团 → 设置` 里可改。

**模型不是手填的**：设置页里的专家下拉读的是宿主 `modelDirectories` 服务（由 `@deepseek-ai/dsh-client-ui-model-selection` 提供）——和「新会话窗口」选模型是同一份目录、同一份 provider 显示名与推理档位；插件不自己维护模型列表。

**仓库不预置任何 `provider` / `model`**：装好后第一件事是去设置页选阵容（不知道有哪些路由就先执行 `/expert routes`）。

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

## 六、HTTP 面（5 个动作）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/expert-panel/api/state` | 运行记录 + `runGroups` + 配置 |
| POST/PUT | `/expert-panel/api/config` | 保存配置（支持显式清空专家位） |
| GET | `/expert-panel/api/detail?childId=` | 子会话工具轨迹 |
| POST | `/expert-panel/api/stop` | 中断专家 |
| POST | `/expert-panel/api/summon` | 从面板向在线会话发起 `/expert` 或 `ask`（会话不在线时返回 409，不假装成功） |

所有路由都先经过宿主 `connection.requestRejection` 的 401/403 信任围栏。

## 七、安装与生效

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

### 手动组合

在 profile 的 `cordis.patch.yml` 里以 `- insert:` 行挂载：

```yaml
- insert:
    - id: expert-panel
      name: 'dsh-expert-panel'
```

- `client.js` 改动：刷新页面即可；
- Host 侧改动：由 loader 热重载生效，必要时重启桌面端。

### 装完先配阵容

打开「设置 → DSH 专家团 → 设置」，用模型下拉（宿主模型目录）至少选一位取证专家；终裁 / 互审 / 日常主力三处同理。没配之前 `/expert` 只会回一句「还没有配置阵容」，不会调用任何模型。只想看路由文本可以执行 `/expert routes`。

> npm 上已有 0.2.1 稳定版；本仓库 `main` 为 0.3.0。安装时优先用 GitHub spec 或本地路径，npm 版本会在发布后同步。

## 八、开发与验证

```bash
npm install
npm run build:client  # 修改 lib/contracts.js 或 src/client/* 后重生成 client.js（零外部依赖）
npm test              # 语法检查 + 架构门禁 (arch-check) + 66 个契约/引擎/存储/HTTP/前端逻辑单测
npm run audit:paths   # 本地绝对路径门禁
npm run check:sanitize
```

代码库采用分层无环架构（`lib/contracts.js` 纯同构领域契约 → `lib/config-store.js` & `lib/session-analytics.js` → `lib/prompts.js` & `lib/run-store.js` → `lib/expert-engine.js` → `http-api.js` / `index.js`；前端源码拆分在 `src/client/*` + `src/client/panel.css`，由 `scripts/build-client.mjs` 确定性拼装为 `client.js`），并由 `scripts/arch-check.mjs` 在 `npm test` 与 CI 中自动防回归。

UI 验证使用 Playwright + Chromium 挂载真实 `client.js` 与模拟宿主接口，覆盖空阵容、空目录、设置同步与失败重试、运行中双锁与灾备、收尾二次确认、完成/降级/失败/收尾卡、多卡追问、断连恢复、键盘导航、深浅色 WCAG AA 对比度计算、390px 手机、减少动态效果以及 57 卡滚动与切换帧率/CLS 压测。

## 九、已知限制

- **需要外部模型可用。** 三个阶段全部跑在你配置的 `provider` / `model` 路由上，插件不做本地推理。某位专家在第 1 步就以 0 输出失败时，会自动切换到备用路由继续（最多连续切换 4 跳且不重复已试路由）；备用路由全部失败该阶段才判失败——「最后拿到了结论」不等于你选的那条路由是好的。
- **每次召唤有真实成本。** 一次多轮评审 = N 位取证专家 + 1 位互审官（`enableArbiter` 打开时再加 1 位终裁），每位都按 `maxStepsPerExpert` 跑预算，按所选模型实际计费。
- **跨模型延迟明显。** 流程是「并行取证 → 串行互审 → 终裁」，端到端通常要几十秒到几分钟；到步数 / 时间预算上限会被强制收口，拿到的是阶段性结论。
- **不替代 diff 级代码评审。** 它产出的是根因裁决与《裁决与后续工作部署指派单》，不是逐行 patch 审阅；落地改动仍须由人或主力模型逐行核对。
- **模型下拉依赖宿主的模型选择包。** 宿主目录没返回模型时只会显示降级提示 +「重新加载模型目录」，不会退回手填。
- **必须自己配阵容，插件不预置模型。** `panelists` 与 `finalExpert` 都留空时，`/expert` 会直接返回「去设置页配置阵容」的提示、`consult_expert_panel` 抛同一句提示、system prompt 顶部也会注入同样的警告——不会拿任何隐式默认模型跑。只配一位取证专家时，这一位同时充当取证 / 互审 / 终裁。

## 十、许可证

MIT