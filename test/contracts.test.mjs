import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  BUDGET,
  LABEL_PREFIX,
  STATUS_TEXT,
  applySettingsPatch,
  buildRunLabel,
  buildSavePayload,
  computeStageState,
  countFailovers,
  dedupeFailoverEvents,
  hasRoster,
  isClearingExpertPatch,
  isValidChildId,
  normalizeConfig,
  parseRunLabel,
  resolveEffectiveRoles,
  routeOf,
  sameRoute,
  stageIdOf,
  stepNudgeAt,
} from "../lib/contracts.js";
import { loadPersistedSettings, savePersistedSettings, settingsFilePath } from "../lib/config-store.js";

test("contracts: buildRunLabel and parseRunLabel round-trip canonically", () => {
  const label = buildRunLabel("终裁", "Opus 4.5");
  assert.ok(label.startsWith(LABEL_PREFIX));
  assert.deepEqual(parseRunLabel(label), { tier: "终裁", expert: "Opus 4.5" });
  assert.deepEqual(parseRunLabel("custom-互审-run"), { tier: "互审", expert: "custom-互审-run" });
  assert.equal(stageIdOf({ roleTag: "final" }), "arbiter");
  assert.equal(stageIdOf({ tier: "互审" }), "review");
  assert.equal(stageIdOf({ trigger: "followup" }), "followup");
  assert.equal(STATUS_TEXT.completed, "已完成");
  assert.equal(STATUS_TEXT.done, "完成");
});

test("contracts: stepNudgeAt and BUDGET bounds are canonical", () => {
  assert.equal(stepNudgeAt(30), 18);
  assert.equal(stepNudgeAt(4), 3);
  assert.equal(BUDGET.MIN_STEPS, 4);
  assert.equal(BUDGET.MAX_STEPS, 90);
  assert.equal(BUDGET.DEFAULT_STEPS, 30);
});

test("contracts: isClearingExpertPatch rejects reasoningEffort-only and malformed patches", () => {
  assert.equal(isClearingExpertPatch(null), true);
  assert.equal(isClearingExpertPatch({}), true);
  assert.equal(isClearingExpertPatch({ label: "", provider: "", model: "" }), true);
  assert.equal(isClearingExpertPatch({ reasoningEffort: "high" }), false);
  assert.equal(isClearingExpertPatch({ label: "", provider: "", model: "", extra: 1 }), false);
  assert.equal(isClearingExpertPatch(["x"]), false);
});

test("contracts: normalizeConfig, resolveEffectiveRoles, and buildSavePayload stay consistent", () => {
  const empty = normalizeConfig({});
  assert.deepEqual(empty.panelists, []);
  assert.equal(empty.workerModel, null);
  assert.equal(empty.finalAuto, true);
  assert.equal(empty.reviewerAuto, true);

  const a = { label: "A", provider: "p", model: "a", reasoningEffort: "high" };
  const b = { label: "B", provider: "p", model: "b" };
  const cfg = normalizeConfig({ panelists: [a, b], finalAuto: true, reviewerAuto: true });
  const roles = resolveEffectiveRoles(cfg);
  assert.equal(sameRoute(roles.finalExpert, a), true);
  assert.equal(routeOf(roles.reviewer), "p/a");

  const payload = buildSavePayload(cfg);
  assert.equal(payload.finalAuto, true);
  assert.equal(isClearingExpertPatch(payload.finalExpert), true);
  assert.equal(payload.workerModel, null);

  const target = normalizeConfig({ panelists: [a], finalExpert: b, finalAuto: false });
  applySettingsPatch(target, payload);
  assert.equal(target.finalAuto, true);
  assert.deepEqual(target.finalExpert, a);

  // Explicit empty panelists must stay empty even if finalExpert is present (host/client parity),
  // whereas omitted panelists retains legacy fallback to [finalExpert].
  const explicitEmpty = normalizeConfig({ panelists: [], finalExpert: b, finalAuto: false });
  assert.deepEqual(explicitEmpty.panelists, []);
  assert.equal(hasRoster(explicitEmpty), false);
  assert.deepEqual(buildSavePayload(explicitEmpty).panelists, []);

  const legacyFinalOnly = normalizeConfig({ finalExpert: b });
  assert.deepEqual(legacyFinalOnly.panelists, [b]);
  assert.equal(hasRoster(legacyFinalOnly), true);
});

test("contracts: computeStageState and dedupeFailoverEvents track multi-hop failover chains", () => {
  const chain = [
    { expertRoute: "p/a", status: "error", failoverHistory: [{ from: "p/a", to: "p/b", role: "source", at: 1 }] },
    {
      expertRoute: "p/b",
      status: "error",
      failoverHistory: [
        { from: "p/a", to: "p/b", role: "target", at: 1 },
        { from: "p/b", to: "p/c", role: "source", at: 2 },
      ],
    },
    { expertRoute: "p/c", status: "completed", failoverHistory: [{ from: "p/b", to: "p/c", role: "target", at: 2 }] },
  ];
  assert.equal(computeStageState(chain), "done");
  assert.equal(countFailovers(chain), 2);
  assert.equal(dedupeFailoverEvents(chain).length, 2);

  const broken = [
    ...chain.slice(0, 2),
    { expertRoute: "p/c", status: "error", failoverHistory: [{ from: "p/b", to: "p/c", role: "target", at: 2 }] },
  ];
  assert.equal(computeStageState(broken), "failed");
  assert.equal(computeStageState([{ status: "interrupted" }]), "interrupted");
});

test("contracts: isValidChildId blocks path traversal and single-dot '.'", () => {
  assert.equal(isValidChildId("child-123_abc.1"), true);
  assert.equal(isValidChildId("."), false);
  assert.equal(isValidChildId(".."), false);
  assert.equal(isValidChildId("../etc/passwd"), false);
  assert.equal(isValidChildId("a/b"), false);
  assert.equal(isValidChildId("a\\b"), false);
  assert.equal(isValidChildId(""), false);
});

test("config-store: atomic savePersistedSettings round-trips, refreshes cache, and rolls back on disk failure", () => {
  const prevHome = process.env.DSH_HOME;
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "dsh-cfg-store-test-"));
  process.env.DSH_HOME = tmpHome;
  try {
    const a = { label: "A", provider: "p", model: "p/a" };
    const cfg = normalizeConfig({});
    savePersistedSettings(cfg, { panelists: [a], maxStepsPerExpert: 45 });
    const files = fs.readdirSync(path.dirname(settingsFilePath()));
    assert.deepEqual(files, ["expert-panel-settings.json"], "atomic rename leaves no stray temp files");

    const loaded = normalizeConfig({});
    loadPersistedSettings(loaded);
    assert.equal(loaded.maxStepsPerExpert, 45);
    assert.deepEqual(loaded.panelists, [a]);

    // Update again -> stat cache must refresh cleanly
    savePersistedSettings(cfg, { maxStepsPerExpert: 60 });
    const reloaded = normalizeConfig({});
    loadPersistedSettings(reloaded);
    assert.equal(reloaded.maxStepsPerExpert, 60);

    // Replace settings file with a non-empty directory so renameSync fails -> live cfg must remain intact!
    const targetFile = settingsFilePath();
    fs.rmSync(targetFile, { force: true });
    fs.mkdirSync(targetFile, { recursive: true });
    fs.writeFileSync(path.join(targetFile, "blocker"), "x");
    assert.throws(() => savePersistedSettings(cfg, { maxStepsPerExpert: 80 }));
    assert.equal(cfg.maxStepsPerExpert, 60, "failed disk save must not mutate in-memory config");
  } finally {
    process.env.DSH_HOME = prevHome;
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});
