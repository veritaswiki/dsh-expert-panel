import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.env.DSH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), "dsh-expert-panel-catalog-"));

const {
  catalogRoutes,
  configuredRoutes,
  readHostModelCatalog,
  validateConfigAgainstCatalog,
} = await import(new URL("../lib/model-catalog.js", import.meta.url).href);
const { loadPersistedSettings, settingsFilePath } = await import(
  new URL("../lib/config-store.js", import.meta.url).href
);
const { registerExpertPanelHttp } = await import(new URL("../http-api.js", import.meta.url).href);
const { createRunStore } = await import(new URL("../lib/run-store.js", import.meta.url).href);

function makeLlm(overrides = {}) {
  return {
    listProviders: () => [
      { id: "alpha", name: "Alpha" },
      { id: "beta", name: "Beta" },
    ],
    listModels: async (provider) => {
      if (provider === "beta") throw new Error("beta offline");
      return [
        { id: "one", name: "One" },
        { id: "two", name: "Two" },
      ];
    },
    resolveModelInfo: async (provider, model) => ({
      reasoning: {
        efforts:
          model === "two"
            ? [{ id: "low", name: "Low" }]
            : [
                { id: "low", name: "Low" },
                { id: "high", name: "High" },
              ],
        defaultEffort: "low",
      },
    }),
    ...overrides,
  };
}

function makeCtx(llm) {
  return {
    get(name) {
      if (name === "llm") return llm;
      return undefined;
    },
  };
}

function makeHttpCtx(llm) {
  let handler;
  const ctx = {
    ...makeCtx(llm),
    inject(_deps, mount) {
      mount({
        effect: (fn) => fn(),
        connection: { requestRejection() { return undefined; } },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
  };
  return { ctx, get handler() { return handler; } };
}

async function putConfig(handler, body) {
  let status;
  let payload;
  await handler(
    {
      url: "/expert-panel/api/config",
      method: "PUT",
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(JSON.stringify(body));
      },
    },
    {
      writeHead(code) { status = code; },
      end(raw) { payload = JSON.parse(raw); },
    },
  );
  return { status, payload };
}

test("readHostModelCatalog mirrors the DSH picker and isolates provider failures", async () => {
  const catalog = await readHostModelCatalog(makeCtx(makeLlm()));
  assert.equal(catalog.ok, true);
  assert.deepEqual(catalog.groups.map((group) => group.id), ["alpha"]);
  assert.deepEqual(catalog.groups[0].models.map((model) => model.id), ["one", "two"]);
  assert.deepEqual(catalog.groups[0].models[0].reasoning.efforts.map((effort) => effort.id), ["low", "high"]);
  assert.equal(catalog.failures.length, 1);
  assert.equal(catalog.failures[0].id, "beta");
});

test("readHostModelCatalog fails closed when the Host llm registry is absent", async () => {
  const catalog = await readHostModelCatalog(makeCtx(undefined));
  assert.equal(catalog.ok, false);
  assert.match(catalog.reason, /llm 模型注册表/);
});

test("validateConfigAgainstCatalog accepts only exact routes and reasoning efforts", async () => {
  const catalog = await readHostModelCatalog(makeCtx(makeLlm()));
  const routes = catalogRoutes(catalog.groups);
  assert.equal(routes.has("alpha/one"), true);
  assert.equal(routes.has("alpha/ghost"), false);

  const valid = {
    panelists: [{ label: "One", provider: "alpha", model: "one", reasoningEffort: "high" }],
    finalExpert: { label: "One", provider: "alpha", model: "one", reasoningEffort: "low" },
    reviewer: { label: "One", provider: "alpha", model: "one" },
    workerModel: { label: "One", provider: "alpha", model: "one" },
  };
  assert.deepEqual(validateConfigAgainstCatalog(valid, catalog.groups), { ok: true, errors: [] });

  const badModel = validateConfigAgainstCatalog(
    { ...valid, panelists: [{ label: "Ghost", provider: "alpha", model: "ghost" }] },
    catalog.groups,
  );
  assert.equal(badModel.ok, false);
  assert.match(badModel.errors.join("\n"), /alpha\/ghost 不在 DSH 模型选择目录中/);

  const badEffort = validateConfigAgainstCatalog(
    { ...valid, panelists: [{ label: "One", provider: "alpha", model: "two", reasoningEffort: "high" }] },
    catalog.groups,
  );
  assert.equal(badEffort.ok, false);
  assert.match(badEffort.errors.join("\n"), /推理档位 high 不在 alpha\/two/);
});

test("configuredRoutes covers panelists, arbiter, reviewer and worker without duplicates", () => {
  const routes = configuredRoutes({
    panelists: [
      { label: "A", provider: "alpha", model: "one" },
      { label: "B", provider: "alpha", model: "two" },
    ],
    finalExpert: { label: "F", provider: "alpha", model: "one" },
    reviewerAuto: false,
    reviewer: { label: "R", provider: "alpha", model: "two" },
    workerModel: { label: "W", provider: "alpha", model: "one" },
    enableArbiter: true,
  });
  assert.deepEqual(
    routes.map((route) => route.slot),
    ["① 取证专家 #1", "① 取证专家 #2", "③ 终裁专家", "② 互审官", "日常主力"],
  );
});

test("HTTP config rejects a route outside DSH's catalog before writing settings", async () => {
  const http = makeHttpCtx(makeLlm());
  registerExpertPanelHttp(http.ctx, { config: {}, store: createRunStore({}) });
  const handler = http.handler;

  const rejected = await putConfig(handler, {
    panelists: [{ label: "Ghost", provider: "alpha", model: "ghost" }],
  });
  assert.equal(rejected.status, 400);
  assert.match(rejected.payload.error, /不在 DSH 模型选择目录中/);
  assert.equal(fs.existsSync(settingsFilePath()), false, "rejected config must not touch disk");

  const accepted = await putConfig(handler, {
    panelists: [{ label: "One", provider: "alpha", model: "one", reasoningEffort: "high" }],
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.payload.ok, true);
  const persisted = loadPersistedSettings({});
  assert.equal(persisted.panelists.length, 1);
  assert.equal(persisted.panelists[0].model, "one");
});

test("HTTP config fails closed when DSH's model catalog is unavailable", async () => {
  const http = makeHttpCtx(undefined);
  registerExpertPanelHttp(http.ctx, { config: {}, store: createRunStore({}) });
  const result = await putConfig(http.handler, {
    panelists: [{ label: "One", provider: "alpha", model: "one" }],
  });
  assert.equal(result.status, 503);
  assert.match(result.payload.error, /llm 模型注册表/);
});
