import test from "node:test";
import assert from "node:assert/strict";

import { BUDGET, computeStageState } from "../lib/contracts.js";
import { createRunStore } from "../lib/run-store.js";
import { buildMemberSlug, createExpertEngine } from "../lib/expert-engine.js";
import { registerExpertPanelHttp } from "../http-api.js";
import { Config, apply as applyPlugin } from "../index.js";

/** Minimal Host llm registry matching the routes used by these tests. */
function fakeLlm() {
  return {
    resolveCallConfig: async () => ({}),
    listProviders: () => [{ id: "p", name: "P" }],
    listModels: async (provider) =>
      provider === "p" ? [{ id: "p/a", name: "A" }, { id: "m", name: "M" }] : [],
    resolveModelInfo: async () => ({
      reasoning: {
        efforts: [
          { id: "low", name: "Low" },
          { id: "high", name: "High" },
        ],
        defaultEffort: "high",
      },
    }),
  };
}

function makeEngineHarness(overrides = {}) {
  const listeners = new Map();
  const interrupts = [];
  const sentMessages = [];
  const childSections = [];
  const guards = [];
  const resident = new Map();

  const rootSession = { id: "root", seq: 0, header: { id: "root", cwd: "/tmp" }, snapshotEvents: () => [] };
  const rootAgent = {
    id: "root",
    status: "running",
    session: rootSession,
    inject() {},
    steer() {},
    followup() {},
  };

  const ctx = {
    get(key) {
      if (key === "agents") return { roots: () => [rootAgent], get: (id) => (id === "root" ? rootAgent : undefined) };
      if (key === "llm") {
        return {
          resolveCallConfig: async () => ({}),
          listProviders: () => [{ id: "p", name: "P" }],
          listModels: async (provider) =>
            provider === "p" ? [{ id: "p/a", name: "A" }, { id: "m", name: "M" }] : [],
          resolveModelInfo: async () => ({
            reasoning: {
              efforts: [
                { id: "low", name: "Low" },
                { id: "high", name: "High" },
              ],
              defaultEffort: "high",
            },
          }),
        };
      }
      return undefined;
    },
    on(event, fn) {
      const list = listeners.get(event) ?? [];
      list.push(fn);
      listeners.set(event, list);
      return () => {
        const idx = list.indexOf(fn);
        if (idx >= 0) list.splice(idx, 1);
      };
    },
    emit(event, ...args) {
      for (const fn of [...(listeners.get(event) ?? [])]) fn(...args);
    },
    effect(fn) {
      const d = fn();
      return typeof d === "function" ? d : () => {};
    },
    tools: {
      get: () => ({}),
      guard(fn) {
        guards.push(fn);
      },
    },
    subagents: {
      manager: { resident },
      getProvider: () => ({ name: "spawn" }),
      interrupt(childId, opts) {
        interrupts.push({ childId, opts });
        overrides.onInterrupt?.(childId, opts);
      },
      async sendMessage(root, childId, content, opts) {
        sentMessages.push({ root, childId, content, opts });
        if (overrides.onSendMessage) return await overrides.onSendMessage(root, childId, content, opts);
      },
      async startActivation(spec) {
        return await overrides.startActivation(spec, { ctx, childSections, resident });
      },
    },
  };

  return { ctx, rootAgent, interrupts, sentMessages, childSections, guards, resident };
}

test("stalledBeforeStart actually triggers watchdog interrupt and timeout banner", async () => {
  let resolveRun;
  const harness = makeEngineHarness({
    onInterrupt() {
      resolveRun?.({ stopReason: "aborted", output: [] });
    },
    async startActivation(spec, { ctx }) {
      const childSession = { id: spec.childId, seq: 0, snapshotEvents: () => [] };
      const childAgent = {
        id: spec.childId,
        session: childSession,
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      return {
        childId: spec.childId,
        result: new Promise((resolve) => {
          resolveRun = resolve;
        }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({
    ctx: harness.ctx,
    config,
    store,
    timing: { watchdogIntervalMs: 10, stallMaxMs: 30, idleTimeoutMs: 5000 },
  });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "Stalled" }], "stall test");
  // The engine intentionally `.unref()`s its watchdog interval; hold a ref'd guard timer in this isolated test.
  const keepAlive = setTimeout(() => {}, 2_000);
  let res;
  try {
    res = await engine.runExpert({
      parent: harness.rootAgent,
      expert: { label: "Stalled", provider: "p", model: "m" },
      tier: "panel",
      roleTag: "panel",
      stageLabel: "独立取证",
      readOnly: true,
      label: "⚡专家团·会诊·Stalled",
      promptBlocks: [{ type: "text", text: "diagnose" }],
      runId,
    });
  } finally {
    clearTimeout(keepAlive);
  }

  assert.equal(harness.interrupts.length, 1, "watchdog must interrupt a stalled initial stream");
  assert.match(res.text, /首步流式响应超时无输出/, "stall timeout banner is emitted");
  assert.equal(store.getChild(res.childId).emptyConclusion, true, "zero-prose stall sets emptyConclusion=true");
});

test("parallel tool calls pause activeWorkMs until ALL overlapping tools return", async () => {
  let resolveRun;
  let capturedSession;
  const harness = makeEngineHarness({
    async startActivation(spec, { ctx }) {
      capturedSession = { id: spec.childId, seq: 0, snapshotEvents: () => [] };
      const childAgent = {
        id: spec.childId,
        session: capturedSession,
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      return {
        childId: spec.childId,
        result: new Promise((resolve) => {
          resolveRun = resolve;
        }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx: harness.ctx, config, store, timing: { watchdogIntervalMs: 1000 } });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "Parallel" }], "parallel tools");
  const promise = engine.runExpert({
    parent: harness.rootAgent,
    expert: { label: "Parallel", provider: "p", model: "m" },
    tier: "panel",
    roleTag: "panel",
    stageLabel: "独立取证",
    readOnly: true,
    label: "⚡专家团·会诊·Parallel",
    promptBlocks: [{ type: "text", text: "diagnose" }],
    runId,
  });

  // Wait briefly for startActivation to wire listeners, then fire two overlapping tool calls
  await new Promise((r) => setTimeout(r, 15));
  harness.ctx.emit("session/event", capturedSession, { type: "tool/call", data: { name: "read" } });
  harness.ctx.emit("session/event", capturedSession, { type: "tool/call", data: { name: "grep" } });
  await new Promise((r) => setTimeout(r, 35));
  // First tool finishes while second is still running for another 45ms
  harness.ctx.emit("session/event", capturedSession, { type: "tool/result", data: {} });
  await new Promise((r) => setTimeout(r, 45));
  harness.ctx.emit("session/event", capturedSession, { type: "tool/result", data: {} });
  resolveRun({ stopReason: "completed", output: [{ type: "text", text: "done" }] });

  const res = await promise;
  const meta = store.getChild(res.childId);
  // Total wall ~95ms, overlapping tools held ~80ms -> activeWorkMs should be far less than 55ms
  assert.ok(meta.activeWorkMs < 55, `expected activeWorkMs < 55ms with refcounted parallel tools, got ${meta.activeWorkMs}ms`);
});

test("empty prose without fallback reasoning still sets emptyConclusion=true and prevents stage=done", async () => {
  const harness = makeEngineHarness({
    async startActivation(spec, { ctx }) {
      const childAgent = {
        id: spec.childId,
        session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      return {
        childId: spec.childId,
        result: Promise.resolve({ stopReason: "completed", output: [] }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx: harness.ctx, config, store });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "Silent" }], "empty output");
  const res = await engine.runExpert({
    parent: harness.rootAgent,
    expert: { label: "Silent", provider: "p", model: "m" },
    tier: "panel",
    roleTag: "panel",
    stageLabel: "独立取证",
    readOnly: true,
    label: "⚡专家团·会诊·Silent",
    promptBlocks: [{ type: "text", text: "diagnose" }],
    runId,
  });

  const meta = store.getChild(res.childId);
  assert.equal(meta.emptyConclusion, true);
  assert.notEqual(computeStageState([meta]), "done", "empty conclusion must never be marked done");
});

test("O3 wrap-up handles max-steps zero-prose cutoff and refreshes telemetry", async () => {
  const events = [
    { seq: 1, type: "step/start" },
    { seq: 2, type: "step/start" },
    { seq: 3, type: "step/start" },
    { seq: 4, type: "assistant/message", data: { usage: { inputTokens: 100, outputTokens: 20 } } },
  ];
  const harness = makeEngineHarness({
    async onSendMessage(_root, childId) {
      events.push({ seq: 5, type: "step/start" });
      events.push({ seq: 6, type: "assistant/message", data: { usage: { inputTokens: 200, outputTokens: 80 } } });
      harness.resident.set(childId, {
        result: {
          promise: Promise.resolve({
            stopReason: "completed",
            output: [{ type: "text", text: "### 最终裁决\n已收敛" }],
          }),
        },
      });
    },
    async startActivation(spec, { ctx }) {
      const childAgent = {
        id: spec.childId,
        session: { id: spec.childId, seq: 0, snapshotEvents: () => events },
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      return {
        childId: spec.childId,
        result: Promise.resolve({ stopReason: "max-steps", output: [] }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx: harness.ctx, config, store, timing: { wrapupTimeoutMs: 500 } });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "Wrapup" }], "wrapup test");
  const res = await engine.runExpert({
    parent: harness.rootAgent,
    expert: { label: "Wrapup", provider: "p", model: "m" },
    tier: "panel",
    roleTag: "panel",
    stageLabel: "独立取证",
    readOnly: true,
    label: "⚡专家团·会诊·Wrapup",
    promptBlocks: [{ type: "text", text: "diagnose" }],
    runId,
  });

  assert.equal(harness.sentMessages.length, 1, "O3 wrap-up message sent on max-steps with 0 prose");
  assert.match(res.text, /最终裁决/);
  assert.equal(res.telemetry.steps, 4, "telemetry re-extracted after wrap-up turn");
  assert.equal(res.telemetry.totalTokens, 400, "wrap-up tokens included in final telemetry");
  assert.equal(store.getChild(res.childId).status, "completed");
});

test("panelistRole is injected once via child agent.ctx and not duplicated into promptBlocks or root section", async () => {
  let receivedPromptBlocks = null;
  let rootSection = null;
  let childSectionCount = 0;
  let createdChild = null;
  const listeners = new Map();
  const rootAgent = {
    id: "root",
    status: "running",
    session: { id: "root", seq: 0, header: { id: "root", cwd: "/tmp" }, snapshotEvents: () => [] },
    inject() {},
    steer() {},
    followup() {},
  };
  let tool;
  const ctx = {
    get(k) {
      if (k === "agents") return { roots: () => [rootAgent], get: (id) => (id === "root" ? rootAgent : undefined) };
      if (k === "llm") return fakeLlm();
      return undefined;
    },
    on(name, fn) {
      const arr = listeners.get(name) ?? [];
      arr.push(fn);
      listeners.set(name, arr);
      return () => {};
    },
    emit(name, payload) {
      for (const fn of listeners.get(name) ?? []) fn(payload);
    },
    effect: (fn) => {
      const d = fn();
      return typeof d === "function" ? d : () => {};
    },
    inject: (_deps, fn) => fn({ commands: { register() {} }, effect: () => () => {}, webServer: { register: () => () => {} }, connection: { requestRejection: () => undefined } }),
    systemPrompt: {
      section(spec) {
        rootSection = spec;
        return () => {};
      },
      context() {
        return () => {};
      },
    },
    tools: {
      get: () => ({}),
      guard() {},
      register(def) {
        tool = def;
      },
    },
    subagents: {
      manager: { resident: new Map() },
      getProvider: () => ({ name: "spawn" }),
      async startActivation(spec) {
        receivedPromptBlocks = spec.request.prompt;
        createdChild = {
          id: spec.childId,
          session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
          ctx: {
            effect: (f) => {
              f();
              return () => {};
            },
            tools: { restrict: () => () => {} },
            systemPrompt: {
              section(s) {
                childSectionCount += 1;
                assert.match(s.text(), /你的身份：专家团成员/);
                return () => {};
              },
            },
            on: () => () => {},
          },
        };
        ctx.emit("agent/created", { agent: createdChild });
        return { childId: spec.childId, result: Promise.resolve({ stopReason: "completed", output: [{ type: "text", text: "ok" }] }) };
      },
    },
  };

  applyPlugin(
    ctx,
    Config({
      enableArbiter: false,
      requireApproval: false,
      panelists: [{ label: "Alpha", provider: "p", model: "p/a" }],
    }),
  );
  await tool.execute(
    { category: "stuck_bug", problem_summary: "bug", attempted_steps: "tried" },
    { agent: rootAgent, signal: new AbortController().signal },
  );

  assert.ok(childSectionCount >= 1, "child agent received panelistRole via agent.ctx.systemPrompt.section");
  const joinedBlocks = receivedPromptBlocks.map((b) => b.text || "").join("\n");
  assert.ok(!joinedBlocks.includes("你的身份：专家团成员"), "panelistRole must not be duplicated into promptBlocks");
  assert.equal(rootSection.text({ agent: createdChild }), "", "root systemPrompt section returns empty for child agent");
});

test("HTTP API returns 400 on invalid JSON and 413 on oversized body", async () => {
  let handler;
  const ctx = {
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection: () => undefined },
        webServer: {
          register(route) {
            handler = route.handler;
            return () => {};
          },
        },
      });
    },
    get: () => undefined,
  };
  registerExpertPanelHttp(ctx, { config: {}, store: createRunStore({}) });

  const invoke = async (rawBody) => {
    let status;
    let payload;
    await handler(
      {
        url: "/expert-panel/api/config",
        method: "POST",
        headers: {},
        async *[Symbol.asyncIterator]() {
          yield Buffer.from(rawBody);
        },
      },
      {
        writeHead(code) {
          status = code;
        },
        end(body) {
          payload = JSON.parse(body);
        },
      },
    );
    return { status, payload };
  };

  const badJson = await invoke("{broken json");
  assert.equal(badJson.status, 400);
  assert.match(badJson.payload.error, /Invalid JSON/);

  const huge = await invoke("a".repeat(70 * 1024));
  assert.equal(huge.status, 413);
  assert.match(huge.payload.error, /too large/);
});

test("RunStore enforces bounded retention without evicting running children and cleans all state on disposeAll", () => {
  const store = createRunStore({});
  const runId = store.beginRun("root", "review", [{ label: "A" }], "retention");

  // Insert one running child + CHILD_RETENTION_LIMIT + 10 completed children
  store.registerChild({ childId: "c-running", runId, rootId: "root", status: "running", startedAt: 1 });
  for (let i = 0; i < BUDGET.CHILD_RETENTION_LIMIT + 10; i++) {
    store.registerChild({ childId: `c-done-${i}`, runId: "old-run", rootId: "root", status: "completed", startedAt: 100 + i });
  }
  assert.ok(store.hasChild("c-running"), "running child must never be evicted");
  assert.equal(store.hasChild("c-done-0"), false, "oldest completed child is evicted past retention cap");
  assert.equal(store.hasChild(`c-done-${BUDGET.CHILD_RETENTION_LIMIT + 9}`), true, "newest completed child is kept");

  const ac = new AbortController();
  const release = store.trackController("root", ac);
  release();
  assert.equal(ac.signal.aborted, false);

  const ac2 = new AbortController();
  store.trackController("root", ac2);
  store.disposeAll();
  assert.equal(ac2.signal.aborted, true, "disposeAll aborts tracked controllers");
  assert.equal(store.hasChild("c-running"), false, "disposeAll clears expertChildren");
  assert.equal(store.getRun(runId), undefined, "disposeAll clears runs");
});

test("buildMemberSlug generates clean generic lower-kebab slugs with collision suffixes", () => {
  const s1 = buildMemberSlug("panel", { label: "DeepSeek R1 Pro", model: "ds/r1" }, []);
  assert.equal(s1, "expert-panel-deepseek-r1-pro");
  const s2 = buildMemberSlug("panel", { label: "DeepSeek R1 Pro", model: "ds/r1" }, [{ name: s1 }]);
  assert.equal(s2, "expert-panel-deepseek-r1-pro-2");
  const s3 = buildMemberSlug("final", { label: "中文专家", model: "provider/model-v2" }, []);
  assert.equal(s3, "expert-final-model");
});

test("tool.execute follow-up registers controller and records interrupted status when stopped via /api/stop", async () => {
  const listeners = new Map();
  let tool;
  let httpHandler;
  const resident = new Map();
  let resolveFollowup;
  const rootAgent = {
    id: "root",
    status: "running",
    session: { id: "root", seq: 0, header: { id: "root", cwd: "/tmp" }, snapshotEvents: () => [] },
    inject() {},
    steer() {},
    followup() {},
  };
  const ctx = {
    get(k) {
      if (k === "agents") return { roots: () => [rootAgent], get: (id) => (id === "root" ? rootAgent : undefined) };
      if (k === "llm") return fakeLlm();
      return undefined;
    },
    on(name, fn) {
      const arr = listeners.get(name) ?? [];
      arr.push(fn);
      listeners.set(name, arr);
      return () => {};
    },
    emit(name, payload) {
      for (const fn of listeners.get(name) ?? []) fn(payload);
    },
    effect: (fn) => {
      const d = fn();
      return typeof d === "function" ? d : () => {};
    },
    inject(_deps, fn) {
      fn({
        commands: { register() {} },
        effect: (f) => f(),
        connection: { requestRejection: () => undefined },
        webServer: {
          register(route) {
            httpHandler = route.handler;
            return () => {};
          },
        },
      });
    },
    systemPrompt: { section: () => () => {}, context: () => () => {} },
    tools: { get: () => ({}), guard() {}, register(def) { tool = def; } },
    subagents: {
      manager: { resident },
      getProvider: () => ({ name: "spawn" }),
      interrupt() {
        resolveFollowup?.({ stopReason: "aborted", output: [{ type: "text", text: "partial followup" }] });
      },
      async sendMessage(_root, childId) {
        resident.set(childId, {
          result: {
            promise: new Promise((resolve) => {
              resolveFollowup = resolve;
            }),
          },
        });
      },
      async startActivation(spec) {
        const childAgent = {
          id: spec.childId,
          session: { id: spec.childId, seq: 0, snapshotEvents: () => [] },
          ctx: {
            effect: (f) => {
              f();
              return () => {};
            },
            tools: { restrict: () => () => {} },
            systemPrompt: { section: () => () => {} },
            on: () => () => {},
          },
        };
        ctx.emit("agent/created", { agent: childAgent });
        return { childId: spec.childId, result: Promise.resolve({ stopReason: "completed", output: [{ type: "text", text: "initial" }] }) };
      },
    },
  };

  applyPlugin(
    ctx,
    Config({
      enableArbiter: false,
      requireApproval: false,
      panelists: [{ label: "Alpha", provider: "p", model: "p/a" }],
    }),
  );

  // First run to create an existing child session
  await tool.execute(
    { category: "stuck_bug", problem_summary: "p", attempted_steps: "a" },
    { agent: rootAgent, signal: new AbortController().signal },
  );

  // Launch tool-based follow-up and stop it via POST /api/stop
  const followupPromise = tool.execute(
    { category: "stuck_bug", problem_summary: "p", attempted_steps: "a", followup_target: "last", followup_question: "dig deeper" },
    { agent: rootAgent, signal: new AbortController().signal },
  );
  await new Promise((r) => setTimeout(r, 15));

  let stopStatus;
  let stopPayload;
  await httpHandler(
    {
      url: "/expert-panel/api/stop",
      method: "POST",
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(JSON.stringify({ sessionId: "root" }));
      },
    },
    { writeHead(c) { stopStatus = c; }, end(b) { stopPayload = JSON.parse(b); } },
  );
  assert.equal(stopStatus, 200);
  assert.ok(stopPayload.stoppedCount >= 1, "UI stop aborts tool-initiated follow-up");

  await followupPromise;

  let statePayload;
  await httpHandler(
    { url: "/expert-panel/api/state", method: "GET", headers: {} },
    { writeHead() {}, end(b) { statePayload = JSON.parse(b); } },
  );
  const fuGroup = statePayload.runGroups.find((g) => g.tier === "followup");
  assert.equal(fuGroup.status, "interrupted", "stopped tool follow-up records interrupted, not completed");
});

test("watchdog captures early tool/call during startActivation and flushes unpaired tool/call on step/start", async () => {
  let resolveRun;
  let capturedSession;
  const harness = makeEngineHarness({
    onInterrupt() {
      resolveRun?.({ stopReason: "aborted", output: [] });
    },
    async startActivation(spec, { ctx }) {
      capturedSession = { id: spec.childId, seq: 0, snapshotEvents: () => [] };
      const childAgent = {
        id: spec.childId,
        session: capturedSession,
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      // Emit tool/call synchronously INSIDE startActivation before it resolves!
      ctx.emit("session/event", capturedSession, { type: "tool/call", data: { name: "bash" } });
      return {
        childId: spec.childId,
        result: new Promise((resolve) => {
          resolveRun = resolve;
        }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({
    ctx: harness.ctx,
    config,
    store,
    timing: { watchdogIntervalMs: 10, stallMaxMs: 25, idleTimeoutMs: 45 },
  });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "EarlyTool" }], "early tool test");
  const keepAlive = setTimeout(() => {}, 2_000);
  try {
    const promise = engine.runExpert({
      parent: harness.rootAgent,
      expert: { label: "EarlyTool", provider: "p", model: "m" },
      tier: "panel",
      roleTag: "panel",
      stageLabel: "独立取证",
      readOnly: true,
      label: "⚡专家团·会诊·EarlyTool",
      promptBlocks: [{ type: "text", text: "diagnose" }],
      runId,
    });

    // Wait past stallMaxMs (25ms): because early tool/call was captured, stall MUST NOT fire!
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(harness.interrupts.length, 0, "early tool/call during startActivation must prevent false stall kill");

    // Emit step/start WITHOUT a prior tool/result -> must flush unpaired activeToolCount so idle timeout triggers!
    harness.ctx.emit("session/event", capturedSession, { type: "step/start" });
    const res = await promise;
    assert.equal(harness.interrupts.length, 1, "flushing unpaired tool/call on step/start unblocks idle watchdog");
    assert.match(res.text, /连续 5 分钟无流式响应/, "triggers idle timeout instead of stall");
  } finally {
    clearTimeout(keepAlive);
  }
});

test("O3 wrap-up timeout interrupts and cancels child subagent and clears currentTool", async () => {
  let cancelCalls = 0;
  const events = [
    { seq: 1, type: "step/start" },
    { seq: 2, type: "step/start" },
    { seq: 3, type: "step/start" },
  ];
  const harness = makeEngineHarness({
    async onSendMessage(_root, childId) {
      store.getChild(childId).currentTool = "read";
      harness.resident.set(childId, {
        handle: {
          agent: {
            cancel() {
              cancelCalls += 1;
            },
          },
        },
        result: {
          // Never resolves -> forces wrapupTimeoutMs expiration
          promise: new Promise(() => {}),
        },
      });
    },
    async startActivation(spec, { ctx }) {
      const childAgent = {
        id: spec.childId,
        session: { id: spec.childId, seq: 0, snapshotEvents: () => events },
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      return {
        childId: spec.childId,
        result: Promise.resolve({ stopReason: "max-steps", output: [] }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx: harness.ctx, config, store, timing: { wrapupTimeoutMs: 25 } });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "SlowWrap" }], "o3 timeout test");
  const keepAlive = setTimeout(() => {}, 1_000);
  let res;
  try {
    res = await engine.runExpert({
      parent: harness.rootAgent,
      expert: { label: "SlowWrap", provider: "p", model: "m" },
      tier: "panel",
      roleTag: "panel",
      stageLabel: "独立取证",
      readOnly: true,
      label: "⚡专家团·会诊·SlowWrap",
      promptBlocks: [{ type: "text", text: "diagnose" }],
      runId,
    });
  } finally {
    clearTimeout(keepAlive);
  }

  assert.equal(harness.interrupts.length, 1, "timed-out O3 wrap-up interrupts child");
  assert.equal(cancelCalls, 1, "timed-out O3 wrap-up cancels resident child agent");
  assert.equal(store.getChild(res.childId).currentTool, "", "currentTool cleared in O3 finally");
  assert.equal(store.getChild(res.childId).emptyConclusion, true);
});

test("runFollowupExpert recovers fallback prose from session events and restores meta.startSeq", async () => {
  const sessionEvents = [
    { seq: 1, type: "step/start" },
    { seq: 2, type: "assistant/message", data: { message: { content: [{ type: "text", text: "initial prose" }] } } },
  ];
  let childSession;
  const harness = makeEngineHarness({
    async onSendMessage(_root, childId) {
      sessionEvents.push({ seq: 3, type: "step/start" });
      sessionEvents.push({
        seq: 4,
        type: "assistant/message",
        data: { message: { content: [{ type: "text", text: "followup fallback prose" }] } },
      });
      childSession.seq = 4;
      harness.resident.set(childId, {
        result: { promise: Promise.resolve({ stopReason: "completed", output: [] }) },
      });
    },
    async startActivation(spec, { ctx }) {
      childSession = {
        id: spec.childId,
        seq: 0,
        snapshotEvents: (fromSeq = 0) => sessionEvents.filter((e) => e.seq > fromSeq),
      };
      const childAgent = {
        id: spec.childId,
        session: childSession,
        ctx: {
          effect: (f) => {
            f();
            return () => {};
          },
          tools: { restrict: () => () => {} },
          systemPrompt: { section: () => () => {} },
          on: () => () => {},
        },
      };
      ctx.emit("agent/created", { agent: childAgent });
      childSession.seq = 2;
      return {
        childId: spec.childId,
        result: Promise.resolve({ stopReason: "completed", output: [{ type: "text", text: "initial prose" }] }),
      };
    },
  });

  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx: harness.ctx, config, store });
  engine.attachGuardsAndLifecycle();

  const run1 = store.beginRun("root", "review", [{ label: "Alpha" }], "initial");
  const initial = await engine.runExpert({
    parent: harness.rootAgent,
    expert: { label: "Alpha", provider: "p", model: "m" },
    tier: "panel",
    roleTag: "panel",
    stageLabel: "独立取证",
    readOnly: true,
    label: "⚡专家团·会诊·Alpha",
    promptBlocks: [{ type: "text", text: "diagnose" }],
    runId: run1,
  });
  const meta = store.getChild(initial.childId);
  assert.equal(meta.startSeq, 0);

  const run2 = store.beginRun("root", "followup", [{ label: "Alpha" }], "followup");
  const fu = await engine.runFollowupExpert({
    parent: harness.rootAgent,
    targetSpec: "last",
    question: "clarify",
    runId: run2,
  });
  assert.equal(fu.text, "followup fallback prose", "followup recovers prose via scanSessionForFallback");
  assert.equal(meta.startSeq, 0, "meta.startSeq is restored to original value after followup");
  assert.equal(store.getRun(run2).followupChild.emptyConclusion, false);
});

test("agent/created disposes prior child disposer BEFORE registering new effect, and pruneChildren preserves active disposers", () => {
  const order = [];
  const harness = makeEngineHarness({});
  const config = { panelists: [], maxStepsPerExpert: 30, expertTimeoutSeconds: 60 };
  const store = createRunStore(config);
  const engine = createExpertEngine({ ctx: harness.ctx, config, store });
  engine.attachGuardsAndLifecycle();

  const runId = store.beginRun("root", "review", [{ label: "Alpha" }], "recreate");
  store.registerChild({
    childId: "child-recreate",
    runId,
    rootId: "root",
    status: "completed",
    startedAt: 1,
    readOnly: true,
    expertLabel: "Alpha",
    expertRoute: "p/m",
  });

  const makeAgent = (gen) => ({
    id: "child-recreate",
    session: { id: "child-recreate", seq: gen, snapshotEvents: () => [] },
    ctx: {
      effect(fn) {
        order.push(`register-${gen}`);
        const cleanup = fn();
        return () => {
          order.push(`dispose-${gen}`);
          cleanup?.();
        };
      },
      tools: { restrict: () => () => {} },
      systemPrompt: { section: () => () => {} },
      on: () => () => {},
    },
  });

  harness.ctx.emit("agent/created", { agent: makeAgent(1) });
  harness.ctx.emit("agent/created", { agent: makeAgent(2) });
  assert.deepEqual(order, ["register-1", "dispose-1", "register-2"], "prior disposer must run before new registration");

  // Even past CHILD_RETENTION_LIMIT, a child with an active disposer or retained run must never be evicted.
  for (let i = 0; i < BUDGET.CHILD_RETENTION_LIMIT + 10; i++) {
    store.registerChild({ childId: `old-${i}`, runId: "untracked", rootId: "root", status: "completed", startedAt: 10 + i });
  }
  assert.equal(store.hasChild("child-recreate"), true, "active-disposer child is protected from retention pruning");
});

test("HTTP API returns 400 on invalid childId and malformed request URL", async () => {
  let handler;
  const ctx = {
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection: () => undefined },
        webServer: {
          register(route) {
            handler = route.handler;
            return () => {};
          },
        },
      });
    },
    get: () => undefined,
  };
  registerExpertPanelHttp(ctx, { config: {}, store: createRunStore({}) });

  const invokeGet = async (url) => {
    let status;
    let payload;
    await handler(
      { url, method: "GET", headers: {} },
      {
        writeHead(code) {
          status = code;
        },
        end(body) {
          payload = body ? JSON.parse(body) : null;
        },
      },
    );
    return { status, payload };
  };

  assert.equal((await invokeGet("/expert-panel/api/detail?childId=../etc/passwd")).status, 400);
  assert.equal((await invokeGet("/expert-panel/api/detail?childId=.")).status, 400);
  assert.equal((await invokeGet("http://[::1")).status, 400);
});

