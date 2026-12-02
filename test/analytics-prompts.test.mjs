import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { PLUGIN_VERSION } from "../lib/config-store.js";
import {
  buildLiveSessionDigest,
  clearProjCache,
  extractChildTelemetry,
  formatTelemetryLedger,
  loadAllProjCaches,
  loadChildDetail,
  parseToolCallInfo,
} from "../lib/session-analytics.js";
import {
  buildMainAgentPromptSection,
  crossReviewPrompt,
  detectSummonTrigger,
  formatDispatch,
  panelistRole,
} from "../lib/prompts.js";

test("parseToolCallInfo unifies tool arg parsing for telemetry and timeline", () => {
  const read = parseToolCallInfo({ name: "read", arguments: JSON.stringify({ file_path: " src/a.js " }) });
  assert.equal(read.fileRead, "src/a.js");
  assert.equal(read.summary, "src/a.js");

  const edit = parseToolCallInfo({ name: "edit", arguments: { file_path: "src/b.js" } });
  assert.equal(edit.fileWritten, "src/b.js");

  const grep = parseToolCallInfo({ name: "grep", arguments: { pattern: "foo", path: "lib" } });
  assert.equal(grep.searchPath, "lib");
  assert.equal(grep.summary, "foo lib");

  const bash = parseToolCallInfo({ name: "bash", arguments: { description: "Run tests", command: "npm test\necho done" } });
  assert.equal(bash.bashEntry, "Run tests (`npm test`)");
  assert.equal(bash.summary, "Run tests");

  const malformed = parseToolCallInfo({ name: "custom", arguments: "{not-json" });
  assert.equal(malformed.name, "custom");
  assert.deepEqual(malformed.args, {});
});

test("buildLiveSessionDigest keeps chronological high-signal events and drops system reminders", () => {
  const session = {
    snapshotEvents: () => [
      { seq: 1, type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "first question" }] } },
      { seq: 2, type: "user/message", data: { source: { kind: "runtime-context" }, content: [{ type: "text", text: "ignored" }] } },
      { seq: 3, type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "<system-reminder>skip</system-reminder>" }] } },
      {
        seq: 4,
        type: "assistant/message",
        data: {
          message: {
            source: { model: "m1" },
            content: [
              { type: "text", text: "investigating" },
              { type: "tool-call", name: "grep" },
              { type: "tool-call", name: "consult_expert_panel" },
            ],
          },
        },
      },
      { seq: 5, type: "tool/result", data: { message: { isError: true, content: [{ type: "text", text: "ENOENT" }] } } },
    ],
  };
  const digest = buildLiveSessionDigest(session, 10);
  assert.ok(digest.includes("first question"));
  assert.ok(!digest.includes("ignored"));
  assert.ok(!digest.includes("<system-reminder>"));
  assert.ok(digest.includes("[调用工具: grep]"));
  assert.ok(!digest.includes("consult_expert_panel"));
  assert.ok(digest.includes("ENOENT"));
  assert.ok(digest.indexOf("first question") < digest.indexOf("ENOENT"), "digest preserves chronological order");
});

test("extractChildTelemetry and formatTelemetryLedger deduplicate failovers cleanly", () => {
  const events = [
    { seq: 1, type: "turn/start" },
    { seq: 2, type: "step/start" },
    { seq: 3, type: "tool/call", data: { name: "read", arguments: { file_path: "lib/a.js" } } },
    { seq: 4, type: "tool/call", data: { name: "write", arguments: { file_path: "lib/b.js" } } },
    { seq: 5, type: "assistant/message", data: { usage: { inputTokens: 1000, outputTokens: 250 } } },
  ];
  const fo = { from: "p/dead", to: "p/live", reason: "error", at: 123, role: "target" };
  const telemetry = extractChildTelemetry({
    startedAt: Date.now() - 2500,
    activeWorkMs: 2000,
    startSeq: 0,
    failover: fo,
    failoverHistory: [fo],
    session: { snapshotEvents: () => events },
  });
  assert.equal(telemetry.steps, 1);
  assert.equal(telemetry.totalTools, 2);
  assert.equal(telemetry.totalTokens, 1250);
  assert.deepEqual(telemetry.filesRead, ["lib/a.js"]);
  assert.deepEqual(telemetry.filesWritten, ["lib/b.js"]);

  const rec = {
    childId: "11111111-2222-3333-4444-555555555555",
    stageLabel: "独立取证",
    expert: { label: "Alpha", provider: "p", model: "live" },
    telemetry,
    failover: fo,
    failoverHistory: [fo],
  };
  const ledger = formatTelemetryLedger([rec, { ...rec, childId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" }]);
  const foMatches = ledger.match(/路由灾备/g) ?? [];
  assert.equal(foMatches.length, 1, "identical failover event is rendered once");

  const dispatch = formatDispatch({
    tier: "review",
    expertsUsed: [rec.expert],
    stopReasons: ["Alpha:completed"],
    finalText: "done",
    config: {},
    childIds: [rec.childId],
    telemetryRecords: [rec],
  });
  assert.ok(dispatch.includes("p/dead"));
  assert.ok(dispatch.includes("p/live"));
});

test("loadChildDetail rejects path traversal childIds and reads in-memory sessions cleanly", () => {
  const traversal = loadChildDetail("../../etc/passwd", new Map());
  assert.equal(traversal.promptText, "");
  assert.deepEqual(traversal.timeline, []);

  const valid = loadChildDetail(
    "child-1",
    new Map([
      [
        "child-1",
        {
          failover: { from: "p/a", to: "p/b" },
          session: {
            snapshotEvents: () => [
              { seq: 1, type: "step/start", data: { step: 1 } },
              { seq: 2, type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "diagnose" }] } },
              { seq: 3, type: "tool/call", data: { name: "read", arguments: { file_path: "index.js" } } },
              { seq: 4, type: "assistant/message", data: { message: { content: [{ type: "text", text: "root cause" }] } } },
            ],
          },
        },
      ],
    ]),
  );
  assert.equal(valid.promptText, "diagnose");
  assert.equal(valid.responseText, "root cause");
  assert.deepEqual(valid.filesRead, ["index.js"]);
  assert.equal(valid.timeline.length, 1);
  assert.equal(valid.failover.to, "p/b");
});

test("loadAllProjCaches evicts entries deleted from disk", () => {
  const prevHome = process.env.DSH_HOME;
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "dsh-projcache-test-"));
  process.env.DSH_HOME = tmpHome;
  clearProjCache();
  try {
    const dir = path.join(tmpHome, "storages", "session_projcache", "sessions");
    fs.mkdirSync(dir, { recursive: true });
    const f1 = path.join(dir, "s1.json");
    const f2 = path.join(dir, "s2.json");
    fs.writeFileSync(f1, JSON.stringify({ record: { identity: { createdAt: 1 }, rows: {} } }));
    fs.writeFileSync(f2, JSON.stringify({ record: { identity: { createdAt: 2 }, rows: {} } }));

    const first = loadAllProjCaches();
    assert.deepEqual([...first.keys()].sort(), ["s1", "s2"]);

    fs.rmSync(f2);
    const second = loadAllProjCaches();
    assert.deepEqual([...second.keys()], ["s1"], "deleted projection file is evicted");
  } finally {
    clearProjCache();
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test("prompts stay truthful and sync version from package.json", () => {
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(PLUGIN_VERSION, pkg.version);

  const mainSection = buildMainAgentPromptSection({
    panelists: [{ label: "A", provider: "p", model: "a" }],
    finalExpert: { label: "A", provider: "p", model: "a" },
    enableArbiter: true,
  });
  assert.ok(mainSection.includes(`dsh-expert-panel ${pkg.version}`));
  assert.ok(!mainSection.includes("并绑定共享任务"), "must not claim removed shared task binding");

  const role = panelistRole({ label: "A", provider: "p", model: "a" }, true, { memberName: "expert-panel-a" });
  assert.ok(!role.includes("100KB+"), "must not hardcode repo-specific file size assumptions");

  const review = crossReviewPrompt(
    { finalExpert: { label: "Arbiter", provider: "p", model: "arb" } },
    "packet",
    [{ expert: { label: "A", provider: "p", model: "a" }, childId: "12345678", text: "ok" }],
  );
  assert.ok(!review.includes("也将作为编队消息同步投递给你"), "must not claim undelivered relay messages");

  const triggerHit = detectSummonTrigger(
    {
      snapshotEvents: () => [
        { type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "@专家 帮我看看" }] } },
      ],
    },
    { enableArbiter: true },
  );
  assert.ok(triggerHit.includes("consult_expert_panel"));

  const triggerMiss = detectSummonTrigger(
    {
      snapshotEvents: () => [
        { type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "rename variable foo to bar" }] } },
      ],
    },
    { enableArbiter: true },
  );
  assert.equal(triggerMiss, "");

  assert.ok(!mainSection.toLowerCase().includes("argon"), "main prompt must not advertise removed @argon alias");
  const legacyArgonMiss = detectSummonTrigger(
    {
      snapshotEvents: () => [
        { type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "@argon check this" }] } },
      ],
    },
    { enableArbiter: true },
  );
  assert.equal(legacyArgonMiss, "", "removed @argon trigger must not fire");
});
