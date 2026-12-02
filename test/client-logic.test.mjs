import test from "node:test";
import assert from "node:assert/strict";

import {
  createPanelStore,
  extractChildMetrics,
  flattenHostModels,
  groupRuns,
  hostModelGroups,
  stageFromRuns,
} from "../src/client/host.js";
import {
  formatCompactDuration,
  formatDuration,
  formatTokens,
  shortCwd,
  shortRoute,
} from "../src/client/ui-kit.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assembleClientBundle,
  assembleClientBundleFromSources,
  stripModuleSyntax,
} from "../scripts/build-client.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("flattenHostModels and hostModelGroups normalize host catalog entries", () => {
  const groups = [
    {
      id: "anthropic",
      name: "Anthropic",
      models: [
        { id: "claude-sonnet", name: "Sonnet", reasoning: { efforts: ["low", "high"] } },
        { id: "claude-opus" },
        null,
      ],
    },
    { id: "empty", name: "Empty", models: [] },
  ];
  const flat = flattenHostModels(groups);
  assert.equal(flat.length, 2);
  assert.equal(flat[0].label, "Sonnet");
  assert.deepEqual(flat[0].reasoning, { efforts: ["low", "high"] });
  assert.equal(flat[1].label, "claude-opus");

  const grouped = hostModelGroups(groups);
  assert.equal(grouped.length, 1, "empty provider group is excluded");
  assert.equal(grouped[0].models.length, 2);
});

test("stageFromRuns delegates failover recovery state to shared lib/contracts.js", () => {
  const stage = stageFromRuns("draft", [
    {
      childId: "c1",
      route: "p/dead",
      activity: "error",
      failover: { from: "p/dead", to: "p/live", reason: "error", at: 1, role: "source" },
    },
    {
      childId: "c2",
      route: "p/live",
      activity: "completed",
      steps: 8,
      failover: { from: "p/dead", to: "p/live", reason: "error", at: 1, role: "target" },
    },
  ]);
  assert.equal(stage.state, "done");
  assert.equal(stage.experts.length, 2);
});

test("groupRuns preserves live followup currentTool and deduplicates failovers", () => {
  const groups = groupRuns(
    [],
    [
      {
        runId: "fu-1",
        sessionId: "s1",
        tier: "followup",
        status: "running",
        startedAt: 2000,
        childIds: ["c1"],
        currentTool: "read",
        tokens: 1200,
        stages: [
          {
            id: "followup",
            label: "多轮追问",
            state: "running",
            experts: [{ childId: "c1", label: "Alpha", route: "p/a", activity: "running", steps: 4, maxSteps: 30 }],
          },
        ],
      },
    ],
  );
  assert.equal(groups.length, 1);
  assert.equal(groups[0].isLive, true);
  assert.equal(groups[0].runs[0].currentTool, "read");
  assert.equal(groups[0].steps, 4);
  assert.equal(groups[0].tokens, 1200);
});

test("createPanelStore tracks live followups in hasLive and prunes removed sessions", () => {
  let listListener = null;
  let unsubscribedS1 = 0;
  let sessionsById = {
    s1: { id: "s1", title: "Session 1" },
  };
  const ctx = {
    effect: (fn) => fn(),
    sessions: {
      list: {
        getSnapshot: () => ({ byId: sessionsById }),
        subscribe: (fn) => {
          listListener = fn;
          return () => {};
        },
      },
      refreshProjections: () => Promise.resolve(),
      binding: (id) =>
        id === "s1"
          ? {
              session: {
                projections: {
                  faceOf: (name) => ({
                    getSnapshot: () => (name === "subagentCatalog" ? [] : null),
                    subscribe: () => () => {
                      if (name === "subagentCatalog") unsubscribedS1 += 1;
                    },
                  }),
                },
              },
            }
          : undefined,
    },
  };

  const store = createPanelStore(ctx);
  store.mount();
  assert.equal(store.getSnapshot().hasLive, false);

  // Live follow-up in runGroups even when flat row is completed keeps hasLive=true for 2s polling!
  store.setHostState({
    runs: [{ childId: "c1", activity: "completed", createdAt: 100 }],
    runGroups: [{ runId: "fu-1", status: "running", tier: "followup" }],
    activeSessions: [{ id: "s1", status: "idle" }],
  });
  assert.equal(store.getSnapshot().hasLive, true, "live followup runGroup keeps hasLive=true");

  // Removing s1 from host session list prunes its projection subscription
  sessionsById = {};
  listListener();
  assert.equal(unsubscribedS1, 1, "removed session projection subscription is cleaned up");
});

test("extractChildMetrics and ui-kit formatters handle edge values cleanly", () => {
  const metrics = extractChildMetrics(
    {
      running: false,
      projectionValues: {
        sessionStats: { steps: 6, turns: 2, llmMs: 2000, toolMs: 500 },
        tokenUsage: { totals: { uncachedInputTokens: 1000, outputTokens: 250, cacheReadTokens: 250, cacheWriteTokens: 0 } },
        modelSelection: { lastUsed: { provider: "p", model: "m" } },
        turnOutline: { turns: [{ prompt: "hello", response: "world" }] },
      },
    },
    { members: [{ id: "c1", name: "expert-panel-m" }], tasks: [] },
    "c1",
  );
  assert.equal(metrics.steps, 6);
  assert.equal(metrics.totalTokens, 1500);
  assert.equal(metrics.route, "p/m");
  assert.equal(metrics.teamMemberName, "expert-panel-m");

  assert.equal(formatDuration(0), "0s");
  assert.equal(formatDuration(65_000), "1m 5s");
  assert.equal(formatCompactDuration(65_000), "1m");
  assert.equal(formatDuration(3_720_000), "1h 2m");
  assert.equal(formatTokens(1_250_000), "1.25M");
  assert.equal(formatTokens(2_400), "2.4k");
  assert.equal(shortCwd("/a/b/c/repo/"), "c/repo");
  assert.equal(shortRoute("provider/org/model"), "org/model");
  assert.equal(shortRoute(""), "未配置");
});

test("build-client assembles deterministic bundle with zero ESM leakage and byte-faithful EP_CSS", () => {
  const bundle = assembleClientBundle();
  assert.ok(bundle.includes("window.__ModuleLoader__.load({"));
  assert.ok(!/^\s*export\s+(?:function|const|let|class)\b/m.test(bundle), "no top-level export keywords remain");
  assert.ok(!/^\s*import\s+[\s\S]*?from\s+['"]/m.test(bundle), "no import statements remain");
  assert.ok(bundle.includes("ctx.inject(['modelDirectories']"), "preserves modelDirectories injection");
  assert.ok(bundle.includes("ctx.locale.register"), "registers the expert-panel locale dictionaries");
  assert.ok(bundle.includes("inject: ['slots', 'sessions', 'uiWorkspace', 'locale']"), "waits for the host locale service");

  const cssDeclIdx = bundle.indexOf("const EP_CSS = `");
  const contractsIdx = bundle.indexOf("/* ═══ lib/contracts.js ═══ */");
  assert.ok(cssDeclIdx > 0 && cssDeclIdx < contractsIdx, "EP_CSS is emitted before client modules (no TDZ hazard)");

  const rawCss = fs.readFileSync(path.join(REPO_ROOT, "src/client/panel.css"), "utf8").trimEnd();
  assert.ok(bundle.includes(`const EP_CSS = \`\n${rawCss}\n\`;`), "EP_CSS is byte-faithful without injected indentation");
});

test("build-client rejects duplicate top-level declarations and unsupported ESM syntax", () => {
  assert.throws(
    () =>
      assembleClientBundleFromSources(
        [
          { relPath: "a.js", raw: "export function dup() { return 1; }\nexport function apply() {}" },
          { relPath: "b.js", raw: "function dup() { return 2; }" },
        ],
        ".a{}",
      ),
    /top-level identifier collision 'dup'/,
  );

  assert.throws(() => stripModuleSyntax("export default function foo() {}", "a.js"), /export default/);
  assert.throws(() => stripModuleSyntax("export { foo } from './b.js';", "a.js"), /re-export/);
  assert.throws(() => stripModuleSyntax("import * as ns from './b.js';", "a.js"), /namespace import/);
  assert.throws(() => stripModuleSyntax("import { foo as bar } from './b.js';", "a.js"), /aliased import/);
  assert.throws(() => stripModuleSyntax("import './side-effect.js';", "a.js"), /side-effect import/);
});
