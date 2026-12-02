import { randomUUID } from "node:crypto";
import { rosterLines, rosterSetupHint, routeOf } from "./contracts.js";
import { PLUGIN_VERSION } from "./config-store.js";
import {
  collectRecordFailovers,
  extractTextFromBlocks,
  formatTelemetryLedger,
} from "./session-analytics.js";

/**
 * Layer 2 — Prompt Templates, Message Builders & Plugin Identity Constants.
 *
 * Single Source of Truth for every prompt, dispatch format, system prompt
 * section, tool/command identifier, and summon trigger detector.
 */

export const TOOL_NAME = "consult_expert_panel";
export const COMMAND_NAME = "expert";
export const LEGACY_COMMAND_NAME = "argon";
export const SECTION_NAME = `tool:${TOOL_NAME}`;
export const SECTION_ORDER = 2850; // right after TOOL_SUBAGENT (2800)

export const CATEGORY_LABELS = Object.freeze({
  stuck_bug: "疑难杂症 / 连续修复失败根因定位",
  architecture: "跨模块复杂架构设计 / 高风险重构",
  multimodal_ui: "多模态视觉诊断 / 复杂 UI 与图形审计",
  algorithm_security: "硬核算法 / 并发竞态 / 安全边界审计",
  red_team_review: "重大变更落地前红队挑刺终审",
  followup: "针对前序专家诊断的多轮追问与复核",
});

export const TIER_LABELS = Object.freeze({
  review: "多轮评审（① 独立取证 → ② 交叉互审 → ③ 终裁定稿）",
  review_no_arbiter: "多轮评审（① 独立取证 → ② 交叉互审）",
  followup: "专家多轮追问（唤醒已有专家子会话继续深挖）",
});

export const DELEGATION_DENY_CANDIDATES = Object.freeze([
  TOOL_NAME,
  "consult_argon_specialist",
  "subagent",
  "subagent_fork",
  "workflow",
  "ralph",
  "spawn_teammate",
]);

export const WRITE_DENY_CANDIDATES = Object.freeze(["write", "edit", "create_worktree"]);

export const WRAPUP_PROMPT_TEXT =
  "⏳ 上一轮已因预算/时长被系统收尾，但尚未输出正式正文结论。请**立即**在当前一步内直接输出结构化《裁决与后续工作部署指派单》：只写你已确认的根因、行号证据与交给主力模型的 Step 1/2/3，禁止再调用任何读取或搜索工具。";

export function deepFreeze(value) {
  if (typeof value !== "object" || value === null || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
  return value;
}

export function createWakingUserMessage(text) {
  return deepFreeze({
    id: randomUUID(),
    role: "user",
    content: [{ type: "text", text }],
    source: { kind: "user" },
  });
}

export function createStepNudgeMessage(liveSteps, budget) {
  return deepFreeze({
    id: randomUUID(),
    role: "user",
    content: [
      {
        type: "text",
        text: `⏳ [专家团调度提示] 你已用掉约 ${liveSteps}/${budget} 步预算。请从下一步开始收口：先把当前的根因判断与修复方案写成结构化结论（哪怕标注「暂定/待验证」），再决定是否继续深挖；务必留至少 2 步用于输出最终《裁决与后续工作部署指派单》。`,
      },
    ],
    source: { kind: "plugin:expert-panel" },
  });
}

export function buildProblemPacket({
  tier,
  category,
  problemSummary,
  attemptedSteps,
  relevantFiles,
  expectedDeliverable,
  userGuidance,
  sessionDigest,
  includeDigest,
}) {
  const sections = [
    `# ⚡ 专家团会诊任务单`,
    `- **会诊层级**：${TIER_LABELS[tier] ?? tier}`,
    `- **问题分类**：${CATEGORY_LABELS[category] ?? category}`,
  ];
  if (problemSummary) sections.push("", `## 1. 核心卡点`, problemSummary);
  if (attemptedSteps) sections.push("", `## 2. 主力模型已尝试的排查与失败记录`, attemptedSteps);
  if (Array.isArray(relevantFiles) && relevantFiles.length > 0) {
    sections.push("", `## 3. 涉及的关键文件`, relevantFiles.map((f) => `- \`${f}\``).join("\n"));
  }
  if (expectedDeliverable) sections.push("", `## 4. 期望专家交付的裁决重点`, expectedDeliverable);
  if (userGuidance) sections.push("", `## 5. 用户附加指示`, userGuidance);
  if (includeDigest && sessionDigest) sections.push("", `## 6. 主会话最近交互与报错摘要`, sessionDigest);
  return sections.join("\n");
}

export function panelistRole(expert, isReadOnly, meta = {}) {
  const memberHint = meta.memberName
    ? `你在本会话编队（Agent Team）中的正式代号为 **\`${meta.memberName}\`**，主控 Agent 代号为 **\`lead\`**。`
    : `你是主会话召集的专家子代理。`;

  return [
    `## ⚡ 你的身份：专家团成员「${expert.label}」（\`${routeOf(expert)}\`）`,
    "",
    `${memberHint}`,
    `你是被召集来会诊一个主力模型（日常廉价模型）搞不定的疑难问题。请先通过 \`read\` / \`grep\` / \`bash\` 等工具查证关键代码与事实，给出**有代码行号与实测证据支撑的高置信度判断**。`,
    "",
    `### 🚀 取证效率纪律（务必遵守，直接决定本轮能否在预算内跑完）`,
    `1. **先定位再精读**：优先 \`grep\` 搜索关键符号拿到行号，再用 \`read(offset, limit)\` 只读目标区间；`,
    `2. **单次读取不超过 200 行**：避免一次性 read 整个大文件，全文读取会让单步耗时暴涨 5–10 倍；`,
    `3. **前 40% 步数内必须产出一版初步结论**（哪怕标为「暂定」），确保即使后续被预算截断也能交回可用成果；`,
    `4. **不要重复读同一文件**：已读过的内容凭记忆引用行号即可。`,
    isReadOnly
      ? `当前为【只读取证】：硬件级禁止调用 \`write\`/\`edit\` 修改任何文件，请把算力全部用在定位根因、核查代码与给出精确方案上。`
      : `当前为【终裁模式】：你可以直接修改最核心、最棘手的关键卡点并运行验证，把大面积机械收尾工作留给主力模型。`,
    "",
    `### 输出要求（务必结构化，便于交叉审阅与汇总）`,
    `1. **根因判断**：一针见血说明问题本质（附精确文件路径与行号证据），以及主力模型此前为什么会卡住；`,
    `2. **置信度**：高 / 中 / 低，并说明已验证的事实与仍不确定的部分；`,
    `3. **修复方案 / 已落地的修改**：精确到文件路径、函数名与行号的改动要点；`,
    `4. **需要终裁吗**：明确回答「不需要」或「需要终裁」，并给出一句理由；`,
    `5. **风险提示与红线**：这个方案可能踩的坑与必须守住的不变量。`,
  ].join("\n");
}

export function crossReviewPrompt(config, packet, verdicts) {
  return [
    `# ⚡ 专家团交叉审阅与汇总（Cross-Review）`,
    "",
    `下面是 ${verdicts.length} 位一线专家对同一个疑难问题的独立诊断。你的任务是**互相挑刺、核对代码证据并收敛结论**，而不是简单复述他们的话。`,
    "",
    `## 原始问题单`,
    packet,
    "",
    `## 各专家独立诊断汇总`,
    verdicts
      .map(
        (entry) =>
          `### 专家「${entry.expert.label}」（\`${routeOf(entry.expert)}\`，编队代号 \`${entry.memberName || entry.childId.slice(0, 8)}\`，执行 ${entry.telemetry?.steps ?? 0} 步 / 工具 ${entry.telemetry?.totalTools ?? 0} 次）\n${entry.text || "（无文本输出）"}`,
      )
      .join("\n\n"),
    "",
    `## 请按以下结构输出（并在结束前用 \`send_message({ target: "lead", message: "【互审收敛快报】..." })\` 同步核心结论）`,
    `1. **共识点**：多数专家一致同意且经代码印证的根因与方案；`,
    `2. **分歧点与裁决**：谁和谁不一致、分歧的实质是什么、哪一边的代码证据更扎实；`,
    `3. **被推翻的判断**：指出哪位专家的结论存在漏洞或与真实代码不符；`,
    `4. **收敛后的最终执行方案**：精确到文件与行号的可执行步骤（Step 1 / Step 2 / Step 3）；`,
    `5. **是否需要终裁**：回答「不需要，方案已收敛」或「需要 ${config.finalExpert.label} 终裁」，并说明理由；`,
    `6. **红线与不变量**：主力模型执行时绝对不能违反的边界条件。`,
  ].join("\n");
}

export function finalArbiterPrompt(config, packet, panelDigest) {
  return [
    `# ⚡ 终裁任务单 · ${config.finalExpert.label}`,
    "",
    `你是本次会诊的**最终裁决者**。请结合代码事实与前置会诊记录：`,
    `1. 判定前置诊断是否正确；如有错误，直接给出正确结论；`,
    `2. 对无法收敛的分歧做出最终架构与算法裁决；`,
    `3. 亲自处理最核心、最微妙的关键卡点（若需要），并通过 \`send_message({ target: "lead", message: "【终裁快报】..." })\` 留存编队通讯记录；`,
    `4. 把剩余的机械施工精确指派回主力模型，节省你宝贵的配额。`,
    "",
    `## 原始问题单`,
    packet,
    "",
    panelDigest
      ? `## 专家团已有的会诊与互审结论\n${panelDigest}`
      : "## 专家团已有的会诊与互审结论\n（本次未经过专家团前置会诊，直接终裁）",
  ].join("\n");
}

export function followupPromptText(question) {
  return [
    `# ⚡ 主控（Lead）对你的第 2+ 轮深度追问与复核请求`,
    "",
    question,
    "",
    `请基于你此前在本会话中已排查的代码上下文继续深挖，必要时补充运行工具验证，并在结束前通过 \`send_message({ target: "lead", message: "【追问复核快报】..." })\` 同步结论摘要。`,
  ].join("\n");
}

export function formatDispatch({
  tier,
  expertsUsed,
  stopReasons,
  panelDigest,
  finalText,
  config,
  userGuidance,
  childIds,
  telemetryRecords,
}) {
  let headline = "# ⚡ DSH 专家团 · 多轮评审结论与后续工作部署指派单";
  if (tier === "followup") {
    headline = "# ⚡ DSH 专家团 · 多轮追问复核结论与后续工作指派单";
  } else if (tier === "review_no_arbiter") {
    headline = "# ⚡ DSH 专家团 · 多轮评审结论与后续工作部署指派单（① 取证 → ② 互审，终裁已关闭）";
  }

  const step4 = `4. **继续追问**：若对某位专家的细节有疑问，可直接用 \`send_message({ target: "<专家编队代号>", message: "..." })\` 或 \`${TOOL_NAME}({ followup_target: "<专家代号>", followup_question: "..." })\` 多轮追问；如需再次评审，重新申请 \`${TOOL_NAME}\` 即可（流程固定为多轮评审）。`;

  const ledgerBlock = formatTelemetryLedger(telemetryRecords);
  const failovers = collectRecordFailovers(telemetryRecords);

  return [
    headline,
    "",
    `- **会诊层级**：${TIER_LABELS[tier] ?? tier}`,
    `- **参与专家**：${expertsUsed.length > 0 ? expertsUsed.map((e) => `${e.label}(\`${routeOf(e)}\`)`).join("、") : "（无）"}`,
    `- **结束状态**：${stopReasons.length > 0 ? stopReasons.join("、") : "n/a"}`,
    `- **专家子会话**：${childIds.length > 0 ? childIds.map((id) => `\`${id}\``).join(" ") : "（无）"}`,
    ...(Array.isArray(telemetryRecords) && telemetryRecords.some((r) => r.memberName)
      ? [
          `- **编队成员代号（支持 \`send_message\` 直接追问）**：${telemetryRecords
            .filter((r) => r.memberName)
            .map((r) => `\`${r.memberName}\`${r.taskId ? ` (任务 \`${r.taskId}\`)` : ""}`)
            .join("、")}`,
        ]
      : []),
    ...(config.workerModel?.model
      ? [`- **交回主力**：${config.workerModel.label}（\`${routeOf(config.workerModel)}\`）`]
      : []),
    ...(failovers.length > 0
      ? [
          `- **路由灾备**：${failovers
            .map((fo) => `\`${fo.from}\` 首步无输出 → 已切换 \`${fo.to}\``)
            .join("；")}`,
        ]
      : []),
    ...(userGuidance ? [`- **用户附加指示**：${userGuidance}`] : []),
    "",
    ledgerBlock ? `${ledgerBlock}\n\n---` : `---`,
    "",
    panelDigest ? `## 专家团会诊与互审过程\n\n${panelDigest}\n\n---\n` : "",
    `## 专家裁决正文\n\n${finalText || "（专家未返回文本内容，请检查子会话日志）"}`,
    "",
    `---`,
    "",
    `## ▶ 主力模型接力执行指令（Mandatory Continuation）`,
    `1. **立即接棒**：专家团已完成会诊/攻坚并下发上述指派单，控制权正式交回给你；`,
    `2. **严守裁决**：严格遵照专家的根因结论与红线约束，**切勿覆盖或回退**专家已完成的修改；`,
    `3. **自动继续**：立即按指派单中的 Step 清单更新 \`todo_write\` 并逐步执行到底，无需再向用户确认；`,
    step4,
  ]
    .filter((part) => part !== "")
    .join("\n");
}

export function buildMainAgentPromptSection(config) {
  const setupHint = rosterSetupHint(config);
  return [
    `## ⚡ DSH 专家团（dsh-expert-panel ${PLUGIN_VERSION}）多轮评审机制`,
    "",
    `> 插件：dsh-expert-panel · 三阶段流程 ① 独立取证 → ② 交叉互审${config.enableArbiter !== false ? " → ③ 终裁定稿" : "（终裁已关闭）"}；没有单专家 / 原地接管等旁路模式。`,
    "",
    ...(setupHint === null
      ? []
      : [
          `> ⚠️ **阵容未配置**：${setupHint}`,
          `> 在用户完成配置之前，不要调用 \`${TOOL_NAME}\`，先把上面这句话转达给用户。`,
          "",
        ]),
    `你身边有一个**多轮评审专家团（DSH 专家团）**，用于处理主力模型搞不定的硬骨头。它只有一个流程：**① 独立取证 → ② 交叉互审${config.enableArbiter !== false ? " → ③ 终裁定稿" : ""}**，没有单专家 / 原地接管等旁路模式。${setupHint === null ? "用户已在「DSH 专家团」设置页配好阵容，启动时只需点一次确认：" : "用户还没配好阵容，先把上面的提示转达给他。"}`,
    "",
    `### 专家团名册`,
    ...rosterLines(config).map((line) => `- ${line}`),
    "",
    `### 何时必须立即调用 \`${TOOL_NAME}\`（含 @ 与自然语言召唤）`,
    `1. **用户通过 \`@\` 或自然语言召唤（最高优先级）**：只要用户在消息中写了 \`@专家\`、\`@专家团\`、\`@argon\`、\`@expert\`，或用自然语言说「请专家看看」「让专家接管」「调用专家」「让专家审核/分析」，你必须**立即在本步调用 \`${TOOL_NAME}\`**，不得自己硬撑或推脱；`,
    `2. **遇到 5 类高价值硬骨头**：`,
    `   - **\`stuck_bug\`**：同一 Bug 自行排查/修复 **≥ 2 次** 仍失败、测试反复挂、修好 A 坏了 B、异步竞态等；`,
    `   - **\`architecture\`**：跨包协议、复杂状态机折叠、核心存储迁移或 10+ 文件耦合改造；`,
    `   - **\`multimodal_ui\`**：复杂 UI 错位、架构图/设计稿审计、复杂 Canvas/CSS 渲染异常；`,
    `   - **\`algorithm_security\`**：复杂 AST/编译器转换、死锁反证、算法级重构、权限/沙箱边界审查；`,
    `   - **\`red_team_review\`**：重大变更或重要报告落地前的专家挑刺终审。`,
    "",
    `### 多轮追问（\`followup_target\` + \`followup_question\` 或 \`send_message\`）`,
    `- 每位召集的专家都会自动注册为当前会话的编队队友（Teammate），你可随时对已有专家发起第 2/3 轮深度追问或补充验证。`,
    "",
    `### 收到指派单后的接力规范`,
    `DSH 专家团处理完毕会下发 **《裁决与后续工作部署指派单》**（附带不可伪造的子会话工具调用与文件改动取证账本）。收到后你必须：`,
    `1. **无条件采纳**其根因裁决与红线约束，切勿回退或覆盖专家已改动的代码；`,
    `2. **立即认领**指派给你的 Step 清单，用 \`todo_write\` 同步进度；`,
    `3. **直接动手执行**剩余编码、清理与验证，让原流程无缝继续，无需再次反问用户。`,
  ].join("\n");
}

export function detectSummonTrigger(session, config) {
  const events = session?.snapshotEvents?.() ?? [];
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    if (ev?.type !== "user/message") continue;
    const sk = ev.data?.source?.kind ?? "";
    if (sk && sk !== "user") continue;
    const txt = extractTextFromBlocks(ev.data?.content);
    if (!txt || txt.startsWith("<system-reminder>") || txt.startsWith("<hindsight_")) continue;
    if (
      /@(专家团|专家|argon|expert)/i.test(txt) ||
      /(请|让|调用|启动|召唤|使用|找).{0,6}(专家团|专家|argon)/i.test(txt) ||
      /(专家团|专家|argon).{0,6}(会诊|接管|审核|看看|诊断|分析|处理|启动)/i.test(txt)
    ) {
      return `⚡ [系统检测到用户通过 @ 或自然语言召唤专家]：用户已在最新消息中要求启动专家机制。请在本步立即调用 \`${TOOL_NAME}\` 工具（无需挑选模型或模式，系统会按「DSH 专家团」设置页配好的阵容走三阶段流程：① 独立取证 → ② 交叉互审${config.enableArbiter !== false ? " → ③ 终裁定稿" : ""}，并向用户弹出极简一键确认卡）！`;
    }
    break;
  }
  return "";
}
