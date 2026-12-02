import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

/* Isolate persisted settings so tests never read the developer's real config. */
process.env.DSH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), "dsh-expert-panel-test-"));
fs.mkdirSync(path.join(process.env.DSH_HOME, "state"), { recursive: true });

const PKG = new URL("../index.js", import.meta.url).pathname;
const { Config, apply: applyPlugin } = await import(PKG);
const { applySettingsPatch } = await import(new URL("../lib/contracts.js", import.meta.url).href);
const { loadPersistedSettings, savePersistedSettings } = await import(new URL("../lib/config-store.js", import.meta.url).href);
const { buildRunGroups } = await import(new URL("../lib/session-analytics.js", import.meta.url).href);
const { createRunStore } = await import(new URL("../lib/run-store.js", import.meta.url).href);
const { registerExpertPanelHttp } = await import(new URL("../http-api.js", import.meta.url).href);

/** Minimal Cordis-shaped ctx that records registrations and can drive the tool. */
function makeContext(agentOutputText = "### 结论\n根因已定位。") {
  const listeners = new Map();
  const created = [];
  const state = { tool: null, sections: [], contexts: [], commands: [], teamState: { id: "root", members: [], tasks: [] } };

  const rootSession = { id: "root", seq: 0, header: { id: "root", cwd: "/tmp" }, append() {}, snapshotEvents: () => [] };
  const rootAgent = { id: "root", status: "running", session: rootSession, inject() {}, steer() {}, followup() {}, model: { select() {} } };

  const agentTeams = {
    config: {},
    journal: {
      state: () => state.teamState,
      async transact(_r, fn) { return await fn(); },
      async appendAndFlush() {},
    },
    listMembers: () => [{ id: "root", name: "lead", role: "lead", status: "running" }],
    listTasks: () => [],
    createTask: async (_r, req) => ({ id: "task-1", revision: 1, status: "pending", subject: req.subject }),
    getTask: () => ({ id: "task-1", revision: 1, status: "pending" }),
    updateTask: async () => ({ id: "task-1", revision: 2, status: "completed" }),
    sendMessage: async () => {},
  };

  const ctx = {
    get(k) {
      if (k === "agentTeams") return agentTeams;
      if (k === "agents") return { roots: () => [rootAgent], get: (id) => (id === "root" ? rootAgent : undefined) };
      if (k === "llm") {
        const models = [
          "fake/arbiter",
          "fake/worker",
          "fake/only",
          "fake/a",
          "fake/b",
          "fake/c",
          "fake/alpha",
          "fake/beta",
          "fake/broken",
          "fake/healthy",
          "fake/reviewer",
        ];
        return {
          listProviders: () => [{ id: "fake", name: "Fake" }],
          listModels: async (provider) =>
            provider === "fake" ? models.map((id) => ({ id, name: id })) : [],
          resolveModelInfo: async () => ({
            reasoning: {
              efforts: [
                { id: "low", name: "Low" },
                { id: "high", name: "High" },
              ],
              defaultEffort: "high",
            },
          }),
          resolveCallConfig: async () => ({}),
        };
      }
      return undefined;
    },
    on(name, fn) {
      const arr = listeners.get(name) ?? [];
      arr.push(fn);
      listeners.set(name, arr);
      return () => {};
    },
    emit(name, payload) { for (const fn of listeners.get(name) ?? []) fn(payload); },
    effect(fn) { const d = fn(); return typeof d === "function" ? d : () => {}; },
    inject(_deps, fn) {
      fn({
        commands: { register(def) { state.commands.push(def); } },
        effect: () => () => {},
        webServer: { register: () => () => {} },
      });
    },
    systemPrompt: {
      section(spec) { state.sections.push(spec); return () => {}; },
      context(spec) { state.contexts.push(spec); return () => {}; },
    },
    tools: { get: () => ({}), guard() {}, register(def) { state.tool = def; } },
    subagents: {
      manager: { resident: new Map() },
      getProvider: () => ({ name: "spawn" }),
      async startActivation(spec) {
        created.push({ label: spec.label, model: spec.request?.agentOptions?.model });
        const childAgent = {
          id: spec.childId,
          session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
          inbox: { append() {} },
          ctx: { effect: (f) => { f(); return () => {}; }, tools: { restrict: () => () => {} }, systemPrompt: { section: () => () => {} }, on: () => () => {} },
        };
        ctx.emit("agent/created", { agent: childAgent });
        return {
          childId: spec.childId,
          result: Promise.resolve({ stopReason: "completed", output: [{ type: "text", text: agentOutputText }] }),
        };
      },
    },
  };
  return { ctx, state, created, rootAgent };
}

const baseConfig = {
  finalExpert: { label: "Arbiter", provider: "fake", model: "fake/arbiter", reasoningEffort: "high" },
  panelists: [{ label: "Arbiter", provider: "fake", model: "fake/arbiter", reasoningEffort: "high" }],
  reviewer: { label: "Arbiter", provider: "fake", model: "fake/arbiter" },
  workerModel: { label: "Worker", provider: "fake", model: "fake/worker" },
  enableArbiter: true,
  requireApproval: false,
};

test("config exposes exactly the 8 supported fields", () => {
  const parsed = Config(baseConfig);
  assert.deepEqual(Object.keys(Config.dict).sort(), [
    "enableArbiter",
    "expertTimeoutSeconds",
    "finalExpert",
    "maxStepsPerExpert",
    "panelists",
    "requireApproval",
    "reviewer",
    "workerModel",
  ]);
  assert.equal(parsed.enableArbiter, true);
});

test("activation registers the tool, prompt section, trigger context and commands", () => {
  const { ctx, state } = makeContext();
  applyPlugin(ctx, Config(baseConfig));
  assert.ok(state.tool, "tool registered");
  assert.equal(state.tool.name, "consult_expert_panel");
  assert.ok(state.sections.length >= 1, "system prompt section registered");
  assert.ok(state.contexts.length >= 1, "trigger context registered");
  assert.equal(state.commands.length, 1, "only canonical /expert command registered");
  assert.equal(state.commands[0].name, "expert");
});

test("prompt section renders non-empty roster text", () => {
  const { ctx, state } = makeContext();
  applyPlugin(ctx, Config(baseConfig));
  const sec = state.sections[0];
  const text = typeof sec.text === "function" ? sec.text() : sec.text;
  assert.ok(String(text).length > 200, "roster prompt is populated");
  assert.ok(String(text).includes("consult_expert_panel"));
});

test("pipeline runs evidence → review → arbiter in order", async () => {
  const { ctx, state, created, rootAgent } = makeContext();
  applyPlugin(ctx, Config(baseConfig));
  const out = await state.tool.execute(
    { category: "architecture", problem_summary: "deep coupling", attempted_steps: "tried twice" },
    { agent: rootAgent, signal: new AbortController().signal },
  );
  assert.equal(created.length, 3, "three stages ran");
  assert.ok(created[0].label.includes("会诊"), "stage 1 = evidence");
  assert.ok(created[1].label.includes("互审"), "stage 2 = cross-review");
  assert.ok(created[2].label.includes("终裁"), "stage 3 = arbiter");
  assert.ok(out.includes("多轮评审结论与后续工作部署指派单"));
});

test("disabling the arbiter runs only the first two stages", async () => {
  const { ctx, state, created, rootAgent } = makeContext();
  applyPlugin(ctx, Config({ ...baseConfig, enableArbiter: false }));
  const out = await state.tool.execute(
    { category: "stuck_bug", problem_summary: "ghost bug", attempted_steps: "two failures" },
    { agent: rootAgent, signal: new AbortController().signal },
  );
  assert.equal(created.length, 2, "arbiter skipped");
  assert.ok(out.includes("终裁已关闭"));
});

test("empty problem_summary is rejected", async () => {
  const { ctx, state, rootAgent } = makeContext();
  applyPlugin(ctx, Config(baseConfig));
  await assert.rejects(
    () => state.tool.execute({ category: "stuck_bug", problem_summary: "", attempted_steps: "x" }, { agent: rootAgent, signal: new AbortController().signal }),
    /problem_summary/,
  );
});

test("Config ships no default roster and no provider strings", () => {
  const parsed = Config({});
  assert.deepEqual(parsed.panelists, [], "panelists default is empty");
  assert.ok(!parsed.finalExpert || !parsed.finalExpert.provider, "finalExpert has no preset provider");
  assert.equal(parsed.maxStepsPerExpert, 30);
  assert.equal(parsed.expertTimeoutSeconds, 1800);
  assert.equal(parsed.enableArbiter, true);
  assert.equal(parsed.requireApproval, true);
});

test("unconfigured roster: tool refuses with a setup hint and spawns nothing", async () => {
  const { ctx, state, created, rootAgent } = makeContext();
  applyPlugin(ctx, Config({}));
  await assert.rejects(
    state.tool.execute(
      { category: "architecture", problem_summary: "deep coupling", attempted_steps: "tried twice" },
      { agent: rootAgent, signal: new AbortController().signal },
    ),
    (error) => /设置 → DSH 专家团 → 设置/.test(String(error?.message ?? "")),
  );
  assert.equal(created.length, 0, "no expert was spawned");
});

test("configured route outside the DSH model catalog is rejected before spawning", async () => {
  const { ctx, state, created, rootAgent } = makeContext();
  applyPlugin(
    ctx,
    Config({ panelists: [{ label: "Ghost", provider: "fake", model: "fake/ghost" }], requireApproval: false }),
  );
  await assert.rejects(
    state.tool.execute(
      { category: "architecture", problem_summary: "deep coupling", attempted_steps: "tried twice" },
      { agent: rootAgent, signal: new AbortController().signal },
    ),
    /不在 DSH 模型选择目录中/,
  );
  assert.equal(created.length, 0, "no expert was spawned for an unlisted route");
});

test("/expert routes lists only the DSH model catalog and never invites hand-typed routes", async () => {
  const { ctx, state, rootAgent } = makeContext();
  applyPlugin(ctx, Config(baseConfig));
  const out = await state.commands[0].handler({
    agent: rootAgent,
    rawInput: "routes",
    attachments: [],
  });
  assert.equal(out.kind, "success");
  assert.match(out.text, /DSH 模型选择目录/);
  assert.match(out.text, /fake\/fake\/arbiter/);
  assert.match(out.text, /推理档位：low \/ high/);
  assert.match(out.text, /不支持手填未列出的路由/);
  assert.doesNotMatch(out.text, /适配器也可能接受未列出的模型/);
});

test("unconfigured roster: /expert returns an error card instead of crashing", async () => {
  const { ctx, state, created, rootAgent } = makeContext();
  applyPlugin(ctx, Config({}));
  const out = await state.commands[0].handler({
    agent: rootAgent,
    rawInput: "帮我看看这个卡点",
    attachments: [],
  });
  assert.equal(out.kind, "error");
  assert.match(out.text, /还没有配置阵容/);
  assert.equal(created.length, 0, "no expert was spawned");
});

test("unconfigured roster: prompt section carries the warning", () => {
  const { ctx, state } = makeContext();
  applyPlugin(ctx, Config({}));
  const section = state.sections[0];
  const text = String(typeof section.text === "function" ? section.text({}) : section.text);
  assert.match(text, /阵容未配置/);
});

test("only panelists configured: the first panelist doubles as arbiter", async () => {
  const { ctx, state, created, rootAgent } = makeContext();
  applyPlugin(ctx, Config({ panelists: [{ label: "Only", provider: "fake", model: "fake/only" }], requireApproval: false }));
  await state.tool.execute(
    { category: "stuck_bug", problem_summary: "p", attempted_steps: "a" },
    { agent: rootAgent, signal: new AbortController().signal },
  );
  assert.equal(created.length, 3, "evidence + review + arbiter all ran");
});

/* ---------- 设置页「用宿主模型选择器选一条模型」→ 落盘 ---------- */

test("picker selection persists exactly as { provider, model, label, reasoningEffort }", () => {
  const picked = { label: "Model X", provider: "prov", model: "prov/x", reasoningEffort: "high" };
  const config = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [] };

  // 选择器可能带上视图字段（supportsEffort 之类），落盘时必须被丢掉
  applySettingsPatch(config, { finalExpert: { ...picked, supportsEffort: true } });
  assert.deepEqual(config.finalExpert, picked, "view-only fields are not persisted");

  savePersistedSettings(config, {});
  const reloaded = { ...config, finalExpert: undefined };
  loadPersistedSettings(reloaded);
  assert.deepEqual(reloaded.finalExpert, picked, "round-trips through the settings file");
  assert.deepEqual(reloaded.panelists, []);
});

test("multi-select of panelists keeps the persisted entry shape", () => {
  const config = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [] };
  applySettingsPatch(config, {
    panelists: [
      { label: "Model A", provider: "p", model: "p/a" },
      { label: "Model B", provider: "p", model: "p/b", reasoningEffort: "low" },
    ],
  });
  assert.deepEqual(config.panelists, [
    { label: "Model A", provider: "p", model: "p/a" },
    { label: "Model B", provider: "p", model: "p/b", reasoningEffort: "low" },
  ]);
});

test("clearing a selection falls back to the first panelist (or unconfigured)", () => {
  const kept = { label: "Model A", provider: "p", model: "p/a" };
  const config = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [kept] };
  applySettingsPatch(config, { finalExpert: kept });
  applySettingsPatch(config, { finalExpert: { label: "", provider: "", model: "" } });
  assert.deepEqual(config.finalExpert, kept, "clearing follows the first panelist");

  const empty = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [] };
  applySettingsPatch(empty, { finalExpert: kept });
  applySettingsPatch(empty, { finalExpert: null });
  assert.deepEqual(empty.finalExpert, { label: "终裁专家", provider: "", model: "" }, "no roster leaves an explicit unconfigured slot");
});

test("client reuses the host modelDirectories service and ships no hand-typed route box", () => {
  const source = fs.readFileSync(new URL("../client.js", import.meta.url), "utf8");
  assert.match(source, /ctx\.inject\(\['modelDirectories'\]/, "mounts the host model catalog service");
  assert.ok(!source.includes("customRoute"), "no hand-typed route input state");
  assert.ok(!source.includes("DEFAULT_MODELS"), "no plugin-owned seed model list");
  assert.ok(source.includes("optgroup"), "renders the host catalog as grouped options");
});

test("package.json declares the host model-selection client package", () => {
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(
    pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-ui-model-selection"),
    "client bundle must wait for the host model-selection UI",
  );
  assert.ok(
    pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-locale"),
    "client bundle must wait for the host locale UI",
  );
});

test("client refreshes parent projections using the 0.2.2 sessions contract", () => {
  let plugin;
  const refreshed = [];
  const registrations = [];
  const source = fs.readFileSync(new URL("../client.js", import.meta.url), "utf8");
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load({ factory }) { plugin = factory(() => ({ createElement() {} })); } } },
  });
  const ctx = {
    sessions: {
      list: { getSnapshot: () => ({ byId: { parent: { id: "parent" } } }), subscribe: () => () => {} },
      binding: () => undefined,
      refreshProjections(id) { refreshed.push(id); return Promise.resolve(); },
    },
    effect: (fn) => fn(),
    get: () => undefined,
    inject() {},
    slots: {
      inject: (_name, fn) => fn(),
      register(options) { registrations.push(options); return () => {}; },
    },
  };
  plugin.apply(ctx);
  assert.deepEqual(refreshed, ["parent"]);
  assert.deepEqual(registrations.map(({ name }) => name), ["main", "sidebar.panellist"]);
});

/* Invoke the registered handler directly: no socket or server is started. */
for (const rejection of [401, 403]) {
  test(`HTTP trust fence returns ${rejection} before URL, body or data access`, async () => {
    let handler;
    let checkedRequest;
    const ctx = {
      inject(deps, mount) {
        assert.deepEqual(deps, ["webServer", "connection"]);
        mount({
          effect: (fn) => fn(),
          connection: { requestRejection(req) { checkedRequest = req; return rejection; } },
          webServer: { register(route) { handler = route.handler; return () => {}; } },
        });
      },
      get() { assert.fail("rejected request must not read host data"); },
    };
    registerExpertPanelHttp(ctx, { config: {}, store: createRunStore({}) });
    const req = {
      headers: {},
      get url() { assert.fail("rejected request must not parse its URL"); },
      get method() { assert.fail("rejected request must not dispatch an action"); },
      [Symbol.asyncIterator]() { assert.fail("rejected request must not read its body"); },
    };
    let status;
    let payload;
    await handler(req, {
      writeHead(code) { status = code; },
      end(body) { payload = JSON.parse(body); },
    });
    assert.equal(checkedRequest, req);
    assert.equal(status, rejection);
    assert.equal(payload.error, rejection === 401 ? "Unauthorized" : "Forbidden");
  });
}

test("HTTP trust fence allows an admitted request through to dispatch", async () => {
  let handler;
  let checks = 0;
  registerExpertPanelHttp({
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { checks += 1; return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
  }, { config: {}, store: createRunStore({}) });
  let status;
  let payload;
  await handler({ url: "/expert-panel/api/unknown", method: "GET", headers: {} }, {
    writeHead(code) { status = code; },
    end(body) { payload = JSON.parse(body); },
  });
  assert.equal(checks, 1);
  assert.equal(status, 404);
  assert.equal(payload.error, "Unknown endpoint: unknown");
});

/* ---------- 三阶段运行聚合、预算与路由灾备 ---------- */

test("run groups fold child sessions into one three-stage pipeline", () => {
  const runs = new Map([
    [
      "r1",
      {
        runId: "r1",
        parentId: "s1",
        tier: "review",
        status: "running",
        startedAt: 1000,
        experts: ["A", "B"],
        childIds: ["c1", "c2", "c3"],
      },
    ],
  ]);
  const children = new Map([
    ["c1", { runId: "r1", childId: "c1", roleTag: "panel", expertLabel: "A", expertRoute: "p/a", status: "running", liveSteps: 8, maxSteps: 30, activeWorkMs: 1000 }],
    ["c2", { runId: "r1", childId: "c2", roleTag: "panel", expertLabel: "B", expertRoute: "p/b", status: "completed", liveSteps: 12, maxSteps: 30, lastTelemetry: { steps: 12 } }],
    ["c3", { runId: "r1", childId: "c3", roleTag: "review", expertLabel: "R", expertRoute: "p/r", status: "running", liveSteps: 2, maxSteps: 20 }],
  ]);
  const groups = buildRunGroups(runs, children, { maxStepsPerExpert: 30 });
  assert.equal(groups.length, 1);
  assert.equal(groups[0].status, "running");
  assert.equal(groups[0].stages[0].state, "running");
  assert.equal(groups[0].stages[1].state, "running");
  assert.equal(groups[0].stages[2].state, "pending");
  assert.equal(groups[0].stages[0].experts.length, 2);
  assert.equal(groups[0].stages[0].experts[0].budget?.maxSteps, undefined, "budget is exposed on flat runs, not duplicated in groups");
});

test("run groups mark skipped arbiter and surface failover + locks", () => {
  const runs = new Map([
    ["r2", { runId: "r2", parentId: "s1", tier: "review_no_arbiter", status: "running", startedAt: 2000, experts: ["A"], childIds: ["c1"] }],
  ]);
  const children = new Map([
    [
      "c1",
      {
        runId: "r2",
        childId: "c1",
        roleTag: "panel",
        expertLabel: "A",
        expertRoute: "p/a",
        status: "running",
        liveSteps: 18,
        maxSteps: 18,
        timeBudgetLocked: true,
        failover: { from: "p/dead", to: "p/a", reason: "error", role: "target" },
      },
    ],
  ]);
  const groups = buildRunGroups(runs, children, { maxStepsPerExpert: 18 });
  assert.equal(groups[0].stages[2].state, "skipped");
  assert.equal(groups[0].failoverCount, 1);
  assert.equal(groups[0].stepLocked, true);
  assert.equal(groups[0].timeLocked, true);
  assert.equal(groups[0].stages[0].experts[0].stepLocked, true);
});

test("settings accept the full 90-step budget and reject out-of-range values", () => {
  const config = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [] };
  applySettingsPatch(config, { maxStepsPerExpert: 90 });
  assert.equal(config.maxStepsPerExpert, 90);
  applySettingsPatch(config, { maxStepsPerExpert: 91 });
  assert.equal(config.maxStepsPerExpert, 90, "out-of-range value is ignored");
  applySettingsPatch(config, { expertTimeoutSeconds: 59 });
  assert.equal(config.expertTimeoutSeconds, 1800, "timeout below one minute is ignored");
});

test("panel summon endpoint calls the registered /expert handler with the live agent", async () => {
  let handler;
  let seen;
  const agent = { id: "sess-1" };
  const ctx = {
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
    get(name) {
      if (name === "agents") return { get: (id) => (id === "sess-1" ? agent : undefined), roots: () => [agent] };
      return undefined;
    },
  };
  registerExpertPanelHttp(ctx, {
    config: {},
    store: createRunStore({}),
    handleCommand: async (invocation) => {
      seen = invocation;
      return { kind: "success", text: "已启动" };
    },
  });
  const body = JSON.stringify({ sessionId: "sess-1", command: "帮我看看这个卡点" });
  let status;
  let payload;
  await handler(
    {
      url: "/expert-panel/api/summon",
      method: "POST",
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(body);
      },
    },
    { writeHead(code) { status = code; }, end(raw) { payload = JSON.parse(raw); } },
  );
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(seen.agent, agent);
  assert.equal(seen.rawInput, "帮我看看这个卡点");
});

test("panel summon endpoint reports an offline session instead of faking success", async () => {
  let handler;
  const ctx = {
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
    get() { return { get: () => undefined, roots: () => [] }; },
  };
  registerExpertPanelHttp(ctx, {
    config: {},
    store: createRunStore({}),
    handleCommand: async () => ({ kind: "success", text: "should not run" }),
  });
  const body = JSON.stringify({ sessionId: "gone", command: "hi" });
  let status;
  let payload;
  await handler(
    {
      url: "/expert-panel/api/summon",
      method: "POST",
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(body);
      },
    },
    { writeHead(code) { status = code; }, end(raw) { payload = JSON.parse(raw); } },
  );
  assert.equal(status, 409);
  assert.match(payload.error, /当前会话不在线/);
});

test("run groups keep the pipeline verdict authoritative over child success", () => {
  const mk = (runStatus, childStatus) => {
    const runs = new Map([
      ["r", { runId: "r", parentId: "s", tier: "review", status: runStatus, startedAt: 1, experts: ["A"], childIds: ["c1"] }],
    ]);
    const children = new Map([
      ["c1", { runId: "r", childId: "c1", roleTag: "panel", expertLabel: "A", expertRoute: "p/a", status: childStatus }],
    ]);
    return buildRunGroups(runs, children, { maxStepsPerExpert: 30 })[0];
  };
  assert.equal(mk("error", "completed").status, "error", "a failed pipeline is not completed just because a child finished");
  assert.equal(mk("running", "completed").status, "running", "a pipeline between stages is still running");
  assert.equal(mk("done", "completed").status, "completed");
});

test("run groups mark partial stages and recover completed failover chains", () => {
  const runs = new Map([
    ["r", { runId: "r", parentId: "s", tier: "review", status: "done", startedAt: 1, experts: ["A", "B", "C"], childIds: ["a", "b", "c"] }],
  ]);
  const children = new Map([
    ["a", { runId: "r", childId: "a", roleTag: "panel", expertLabel: "A", expertRoute: "p/a", status: "error", failover: { from: "p/a", to: "p/b", reason: "error", at: 1, role: "source" }, failoverHistory: [{ from: "p/a", to: "p/b", reason: "error", at: 1, role: "source" }] }],
    ["b", { runId: "r", childId: "b", roleTag: "panel", expertLabel: "B", expertRoute: "p/b", status: "error", failover: { from: "p/b", to: "p/c", reason: "error", at: 2, role: "source" }, failoverHistory: [{ from: "p/a", to: "p/b", reason: "error", at: 1, role: "target" }, { from: "p/b", to: "p/c", reason: "error", at: 2, role: "source" }] }],
    ["c", { runId: "r", childId: "c", roleTag: "panel", expertLabel: "C", expertRoute: "p/c", status: "completed", failover: { from: "p/b", to: "p/c", reason: "error", at: 2, role: "target" }, failoverHistory: [{ from: "p/a", to: "p/b", reason: "error", at: 1, role: "target" }, { from: "p/b", to: "p/c", reason: "error", at: 2, role: "source" }, { from: "p/b", to: "p/c", reason: "error", at: 2, role: "target" }] }],
  ]);
  const group = buildRunGroups(runs, children, { maxStepsPerExpert: 30 })[0];
  assert.equal(group.stages[0].state, "done", "the chain ends at a concluded expert");
  assert.equal(group.failoverCount, 2, "consecutive failovers are counted as separate events");

  const mixed = new Map([
    ["a", { runId: "r", childId: "a", roleTag: "panel", expertLabel: "A", expertRoute: "p/a", status: "completed" }],
    ["b", { runId: "r", childId: "b", roleTag: "panel", expertLabel: "B", expertRoute: "p/b", status: "error" }],
  ]);
  const degraded = buildRunGroups(runs, mixed, { maxStepsPerExpert: 30 })[0];
  assert.equal(degraded.stages[0].state, "degraded", "one unrecovered failure is partial completion, not done");
});

test("follow-first is persistent across roster changes and survives reload", () => {
  const a = { label: "A", provider: "p", model: "p/a" };
  const b = { label: "B", provider: "p", model: "p/b" };
  const config = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [a] };
  applySettingsPatch(config, { finalExpert: null, reviewer: null });
  assert.equal(config.finalAuto, true);
  assert.equal(config.reviewerAuto, true);
  assert.deepEqual(config.finalExpert, a);
  applySettingsPatch(config, { panelists: [b] });
  assert.deepEqual(config.finalExpert, b, "auto follows the new first panelist");
  assert.deepEqual(config.reviewer, b);
  applySettingsPatch(config, { finalExpert: a, reviewer: a });
  assert.equal(config.finalAuto, false);
  applySettingsPatch(config, { panelists: [b] });
  assert.deepEqual(config.finalExpert, a, "an explicit pick does not follow roster changes");

  const file = path.join(process.env.DSH_HOME, "state", "expert-panel-settings.json");
  try {
    applySettingsPatch(config, { panelists: [a], finalExpert: null, reviewer: null });
    savePersistedSettings(config, {});
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.equal(saved.finalAuto, true);
    assert.equal(saved.finalExpert, null);
    assert.equal(saved.reviewerAuto, true);
    assert.equal(saved.reviewer, null);
    const fresh = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [a] };
    loadPersistedSettings(fresh);
    assert.equal(fresh.finalAuto, true);
    assert.deepEqual(fresh.finalExpert, a, "loading resolves the current first panelist");
    assert.deepEqual(fresh.reviewer, a);
  } finally {
    fs.rmSync(file, { force: true });
  }
});

test("malformed clear patches keep the previous route", () => {
  const a = { label: "A", provider: "p", model: "p/a" };
  const config = { enableArbiter: true, requireApproval: true, maxStepsPerExpert: 30, expertTimeoutSeconds: 1800, panelists: [a], finalExpert: a, reviewer: a };
  for (const patch of [
    { finalExpert: [a] },
    { finalExpert: { provider: 1, model: 2 } },
    { finalExpert: { label: "", provider: "", model: "", unexpected: true } },
  ]) {
    applySettingsPatch(config, patch);
    assert.deepEqual(config.finalExpert, a, `invalid patch ${JSON.stringify(patch)} must not clear`);
    assert.equal(config.finalAuto, false, "invalid patch is not treated as auto-clear");
  }
});

test("/expert command launches all configured panelists without TDZ crash and forwards attachments", async () => {
  const { ctx, state, rootAgent } = makeContext();
  const seenPrompts = [];
  ctx.subagents.startActivation = async (spec) => {
    seenPrompts.push({ label: spec.label, prompt: spec.request?.prompt });
    const childAgent = {
      id: spec.childId,
      session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
      inbox: { append() {} },
      ctx: { effect: (f) => { f(); return () => {}; }, tools: { restrict: () => () => {} }, systemPrompt: { section: () => () => {} }, on: () => () => {} },
    };
    ctx.emit("agent/created", { agent: childAgent });
    return {
      childId: spec.childId,
      result: Promise.resolve({ stopReason: "completed", output: [{ type: "text", text: "ok" }] }),
    };
  };
  applyPlugin(
    ctx,
    Config({
      ...baseConfig,
      panelists: [
        { label: "Alpha", provider: "fake", model: "fake/alpha" },
        { label: "Beta", provider: "fake", model: "fake/beta" },
      ],
    }),
  );
  const imgAttachment = { type: "image", mimeType: "image/png", data: "abc" };
  const out = await state.commands[0].handler({
    agent: rootAgent,
    rawInput: "定位偶发 401 鉴权失败",
    attachments: [imgAttachment],
  });
  assert.equal(out.kind, "success");
  assert.match(out.text, /Alpha、Beta/);
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(seenPrompts.length, 4, "2 panelists + 1 reviewer + 1 arbiter");
  assert.equal(seenPrompts[0].prompt[0], imgAttachment, "attachments are forwarded to panelists");
  assert.equal(seenPrompts[2].prompt[0], imgAttachment, "attachments are forwarded to Stage 2 reviewer");
  assert.equal(seenPrompts[3].prompt[0], imgAttachment, "attachments are forwarded to Stage 3 arbiter");
});

test("patching panelists from 1 to 3 keeps maxPanelists in sync", () => {
  const config = { maxPanelists: 1, panelists: [{ label: "A", provider: "p", model: "p/a" }] };
  applySettingsPatch(config, {
    panelists: [
      { label: "A", provider: "p", model: "p/a" },
      { label: "B", provider: "p", model: "p/b" },
      { label: "C", provider: "p", model: "p/c" },
    ],
  });
  assert.equal(config.panelists.length, 3);
  assert.equal(config.maxPanelists, 3);
});

test("failover subagent label reflects the fallback expert rather than the failed route", async () => {
  const { ctx, state, rootAgent } = makeContext();
  const labels = [];
  let attempt = 0;
  ctx.subagents.startActivation = async (spec) => {
    labels.push(spec.label);
    const childAgent = {
      id: spec.childId,
      session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
      inbox: { append() {} },
      ctx: { effect: (f) => { f(); return () => {}; }, tools: { restrict: () => () => {} }, systemPrompt: { section: () => () => {} }, on: () => () => {} },
    };
    ctx.emit("agent/created", { agent: childAgent });
    attempt += 1;
    if (attempt === 1) {
      return { childId: spec.childId, result: Promise.resolve({ stopReason: "error", output: [] }) };
    }
    return { childId: spec.childId, result: Promise.resolve({ stopReason: "completed", output: [{ type: "text", text: "结论" }] }) };
  };
  applyPlugin(
    ctx,
    Config({
      ...baseConfig,
      enableArbiter: false,
      panelists: [
        { label: "BrokenOne", provider: "fake", model: "fake/broken" },
        { label: "HealthyTwo", provider: "fake", model: "fake/healthy" },
      ],
      reviewer: { label: "HealthyTwo", provider: "fake", model: "fake/healthy" },
    }),
  );
  await state.tool.execute(
    { category: "stuck_bug", problem_summary: "p", attempted_steps: "a" },
    { agent: rootAgent, signal: new AbortController().signal },
  );
  const failoverLabel = labels.find((l) => l.includes("灾备"));
  assert.ok(failoverLabel, "a failover child was spawned");
  assert.ok(failoverLabel.includes("HealthyTwo"), `expected fallback label HealthyTwo, got ${failoverLabel}`);
  assert.ok(!failoverLabel.includes("BrokenOne"), `must not retain failed model name: ${failoverLabel}`);
});

test("buildRunGroups surfaces followup runs via childIds and preserves interrupted status", () => {
  const runs = new Map([
    ["f1", { runId: "f1", parentId: "s1", tier: "followup", status: "running", startedAt: 2000, experts: ["A"], childIds: ["c1"] }],
    ["i1", { runId: "i1", parentId: "s1", tier: "review_no_arbiter", status: "done", startedAt: 1000, experts: ["A"], childIds: ["c2"] }],
  ]);
  const children = new Map([
    ["c1", { runId: "orig", childId: "c1", roleTag: "final", expertLabel: "A", expertRoute: "p/a", status: "running", liveSteps: 2, maxSteps: 30 }],
    ["c2", { runId: "i1", childId: "c2", roleTag: "panel", expertLabel: "A", expertRoute: "p/a", status: "interrupted", liveSteps: 4, maxSteps: 30 }],
  ]);
  const groups = buildRunGroups(runs, children, { maxStepsPerExpert: 30 });
  const followup = groups.find((g) => g.runId === "f1");
  const interrupted = groups.find((g) => g.runId === "i1");
  assert.equal(followup.stages.length, 1);
  assert.equal(followup.stages[0].id, "followup");
  assert.equal(followup.stages[0].experts.length, 1, "followup child matched through run.childIds");
  assert.equal(interrupted.status, "interrupted");
});

test("POST /api/stop only interrupts running children and leaves completed runs untouched", async () => {
  let handler;
  const interruptedIds = [];
  const children = new Map([
    ["c-done", { runId: "r-old", parentId: "sess-1", childId: "c-done", roleTag: "final", expertLabel: "Old", status: "completed", finalResponsePreview: "old verdict" }],
    ["c-live", { runId: "r-live", parentId: "sess-1", childId: "c-live", roleTag: "panel", expertLabel: "Live", status: "running" }],
  ]);
  const runs = new Map([
    ["r-old", { runId: "r-old", parentId: "sess-1", tier: "review", status: "done", startedAt: 1000, childIds: ["c-done"], experts: ["Old"] }],
    ["r-live", { runId: "r-live", parentId: "sess-1", tier: "review", status: "running", startedAt: 2000, childIds: ["c-live"], experts: ["Live"] }],
  ]);
  const controller = new AbortController();
  const ctx = {
    subagents: {
      interrupt: (cid) => interruptedIds.push(cid),
      manager: { resident: new Map() },
    },
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
    get(name) {
      if (name === "agents") {
        return {
          get: (id) => ({ id, status: id === "c-live" ? "running" : "idle" }),
          roots: () => [],
        };
      }
      return undefined;
    },
  };
  registerExpertPanelHttp(ctx, {
    config: {},
    store: createRunStore({}, {
      expertChildren: children,
      manualControllers: new Map([["sess-1", new Set([controller])]]),
      runs,
    }),
  });
  let status;
  let payload;
  await handler(
    {
      url: "/expert-panel/api/stop",
      method: "POST",
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(JSON.stringify({ sessionId: "sess-1" }));
      },
    },
    { writeHead(code) { status = code; }, end(raw) { payload = JSON.parse(raw); } },
  );
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.deepEqual(interruptedIds, ["c-live"], "only the running child is interrupted");
  assert.equal(children.get("c-done").status, "completed", "completed historical child must not be marked interrupted");
  assert.equal(children.get("c-live").status, "interrupted");
  assert.equal(children.get("c-live").userStopped, true);
  assert.equal(controller.signal.aborted, true);
});

test("multi-route failover never ping-pongs infinitely when every panelist fails at step 0", async () => {
  const { ctx, state, rootAgent } = makeContext();
  const spawnedRoutes = [];
  ctx.subagents.startActivation = async (spec) => {
    spawnedRoutes.push(`${spec.request?.provider}/${spec.request?.model}`);
    const childAgent = {
      id: spec.childId,
      session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
      inbox: { append() {} },
      ctx: { effect: (f) => { f(); return () => {}; }, tools: { restrict: () => () => {} }, systemPrompt: { section: () => () => {} }, on: () => () => {} },
    };
    ctx.emit("agent/created", { agent: childAgent });
    return { childId: spec.childId, result: Promise.resolve({ stopReason: "error", output: [] }) };
  };
  applyPlugin(
    ctx,
    Config({
      ...baseConfig,
      enableArbiter: false,
      panelists: [
        { label: "A", provider: "fake", model: "fake/a" },
        { label: "B", provider: "fake", model: "fake/b" },
        { label: "C", provider: "fake", model: "fake/c" },
      ],
      reviewer: { label: "A", provider: "fake", model: "fake/a" },
    }),
  );
  const res = await state.tool.execute(
    { category: "stuck_bug", problem_summary: "all fail", attempted_steps: "none" },
    { agent: rootAgent, signal: new AbortController().signal },
  );
  const text = typeof res === "string" ? res : JSON.stringify(res);
  assert.match(text, /失败|未|error/i, "returns failure summary after exhausting failover routes");
  // 3 panelists × 4 distinct routes (3 panelists + baseConfig.finalExpert) = 12 finite activations; zero ping-pong loop
  assert.equal(spawnedRoutes.length, 12, `expected 12 finite failover activations, got ${spawnedRoutes.length}`);
});

test("buildRunGroups and /api/state isolate followupChild from original completed run", async () => {
  const origChild = {
    runId: "r-orig",
    parentId: "s1",
    childId: "c-orig",
    roleTag: "final",
    stageLabel: "终裁定稿",
    expertLabel: "Arbiter",
    expertRoute: "p/arbiter",
    status: "completed",
    startedAt: 1000,
    liveSteps: 10,
    maxSteps: 30,
    finalResponsePreview: "original verdict text",
    activeFollowup: {
      runId: "r-fu",
      childId: "c-orig",
      roleTag: "followup",
      stageLabel: "追问",
      expertLabel: "Arbiter",
      expertRoute: "p/arbiter",
      status: "running",
      startedAt: 2000,
      liveSteps: 1,
      maxSteps: 30,
      currentTool: "read_file",
    },
  };
  const runs = new Map([
    ["r-orig", { runId: "r-orig", parentId: "s1", tier: "review", status: "done", startedAt: 1000, experts: ["Arbiter"], childIds: ["c-orig"] }],
    [
      "r-fu",
      {
        runId: "r-fu",
        parentId: "s1",
        tier: "followup",
        status: "done",
        startedAt: 2000,
        experts: ["Arbiter"],
        childIds: ["c-orig"],
        followupChild: {
          runId: "r-fu",
          childId: "c-orig",
          roleTag: "followup",
          stageLabel: "追问",
          expertLabel: "Arbiter",
          expertRoute: "p/arbiter",
          status: "completed",
          startedAt: 2000,
          liveSteps: 3,
          maxSteps: 30,
          responsePreview: "followup answer text",
          promptPreview: "explain line 42",
          lastTelemetry: { totalTokens: 512, steps: 3 },
        },
      },
    ],
  ]);
  const children = new Map([["c-orig", origChild]]);
  const groups = buildRunGroups(runs, children, { maxStepsPerExpert: 30 });
  const origGroup = groups.find((g) => g.runId === "r-orig");
  const fuGroup = groups.find((g) => g.runId === "r-fu");
  assert.equal(origGroup.status, "completed", "original completed run stays completed during/after followup");
  assert.equal(fuGroup.status, "completed");
  assert.equal(fuGroup.finalText, "followup answer text");
  assert.equal(fuGroup.promptText, "explain line 42");
  assert.equal(fuGroup.tokens, 512);
  assert.equal(fuGroup.stages[0].experts[0].steps, 3);

  let handler;
  const ctx = {
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
    get: () => undefined,
  };
  registerExpertPanelHttp(ctx, {
    config: { maxStepsPerExpert: 30 },
    store: createRunStore({ maxStepsPerExpert: 30 }, {
      expertChildren: children,
      manualControllers: new Map(),
      runs,
    }),
  });
  let status;
  let snapshot;
  await handler(
    { url: "/expert-panel/api/state", method: "GET", headers: {} },
    { writeHead(code) { status = code; }, end(raw) { snapshot = JSON.parse(raw); } },
  );
  assert.equal(status, 200);
  const origRow = snapshot.runs.find((r) => r.childId === "c-orig");
  assert.equal(origRow.activity, "completed", "snapshot must not flip completed original child to running");
  assert.equal(origRow.responsePreview, "original verdict text", "original verdict preview is preserved");
});

test("POST /api/stop with both {childId, sessionId} during active followup leaves completed parent meta intact", async () => {
  let handler;
  const interruptedIds = [];
  const parentMeta = {
    runId: "r-orig",
    parentId: "sess-1",
    childId: "c-shared",
    roleTag: "final",
    expertLabel: "Arbiter",
    status: "completed",
    finalResponsePreview: "original verdict",
    activeFollowup: {
      runId: "r-fu",
      childId: "c-shared",
      roleTag: "followup",
      status: "running",
      userStopped: false,
    },
  };
  const children = new Map([["c-shared", parentMeta]]);
  const ctx = {
    subagents: {
      interrupt: (cid) => interruptedIds.push(cid),
      manager: { resident: new Map() },
    },
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
    get(name) {
      if (name === "agents") {
        // Live child stays 'running' synchronously while cancel unwinds
        return { get: (id) => ({ id, status: "running" }), roots: () => [] };
      }
      return undefined;
    },
  };
  registerExpertPanelHttp(ctx, {
    config: {},
    store: createRunStore({}, {
      expertChildren: children,
      manualControllers: new Map(),
      runs: new Map(),
    }),
  });
  let status;
  await handler(
    {
      url: "/expert-panel/api/stop",
      method: "POST",
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(JSON.stringify({ childId: "c-shared", sessionId: "sess-1" }));
      },
    },
    { writeHead(code) { status = code; }, end() {} },
  );
  assert.equal(status, 200);
  assert.deepEqual(interruptedIds, ["c-shared"], "interrupted exactly once, not twice");
  assert.equal(parentMeta.activeFollowup.status, "interrupted");
  assert.equal(parentMeta.activeFollowup.userStopped, true);
  assert.equal(parentMeta.status, "completed", "completed parent expert meta must remain completed");
  assert.notEqual(parentMeta.userStopped, true, "completed parent expert meta must not be marked userStopped");
});

test("stopping mid-pipeline prevents Stage 2/3 from spawning and reports interrupted status", async () => {
  const { ctx, state, rootAgent } = makeContext();
  const spawnedStages = [];
  const ac = new AbortController();
  ctx.subagents.startActivation = async (spec) => {
    spawnedStages.push(spec.label);
    const childAgent = {
      id: spec.childId,
      session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
      inbox: { append() {} },
      ctx: { effect: (f) => { f(); return () => {}; }, tools: { restrict: () => () => {} }, systemPrompt: { section: () => () => {} }, on: () => () => {} },
    };
    ctx.emit("agent/created", { agent: childAgent });
    // Simulate user stopping during Stage 1
    ac.abort(new Error("user stopped"));
    return { childId: spec.childId, result: Promise.resolve({ stopReason: "aborted", output: [{ type: "text", text: "partial" }] }) };
  };
  applyPlugin(
    ctx,
    Config({
      ...baseConfig,
      enableArbiter: true,
      panelists: [{ label: "Alpha", provider: "fake", model: "fake/alpha" }],
      reviewer: { label: "Reviewer", provider: "fake", model: "fake/reviewer" },
      finalExpert: { label: "Arbiter", provider: "fake", model: "fake/arbiter" },
    }),
  );
  await state.tool.execute(
    { category: "stuck_bug", problem_summary: "stop mid-run", attempted_steps: "none" },
    { agent: rootAgent, signal: ac.signal },
  );
  assert.equal(spawnedStages.length, 1, `Stage 2/3 must NOT spawn after stop, saw: ${spawnedStages.join(", ")}`);

  // Also verify buildRunGroups marks mid-pipeline stop (Stage 1 done, Stage 2 interrupted) as interrupted
  const runs = new Map([
    ["r-mid", { runId: "r-mid", parentId: "s1", tier: "review", status: "interrupted", startedAt: 1000, experts: ["Alpha"], childIds: ["c1", "c2"] }],
  ]);
  const children = new Map([
    ["c1", { runId: "r-mid", childId: "c1", roleTag: "panel", expertLabel: "Alpha", status: "completed", liveSteps: 5, maxSteps: 30 }],
    ["c2", { runId: "r-mid", childId: "c2", roleTag: "review", expertLabel: "Reviewer", status: "interrupted", liveSteps: 2, maxSteps: 30 }],
  ]);
  const group = buildRunGroups(runs, children, { maxStepsPerExpert: 30 })[0];
  assert.equal(group.status, "interrupted", "mid-pipeline stop must report interrupted, not completed");
});



