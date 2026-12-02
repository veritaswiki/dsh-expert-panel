#!/usr/bin/env node
/**
 * Machine-enforced architectural invariant checker for dsh-expert-panel.
 *
 * Enforces:
 * 1. Acyclic layered dependency DAG (L0 -> L1 -> L2 -> L3 -> L4, Client C0..C3 -> L0 only)
 * 2. Pure isomorphic Layer 0 (`lib/contracts.js` has zero Node/DOM imports or globals)
 * 3. Single Source of Truth (no duplicate LABEL_PREFIX literal, step nudge math, or version hardcoding)
 * 4. Generated `client.js` bundle freshness (`build-client.mjs` deterministic match)
 * 5. Package tarball coverage (`lib/*.js` shipped, zero runtime/dev dependencies)
 * 6. CSS hygiene (no duplicate @keyframes names/bodies, no dead `.ep-input`, spinner reduced-motion rule)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assembleClientBundle } from "./build-client.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

function fail(message) {
  errors.push(message);
}

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function listJsFiles(dirRel) {
  const abs = path.join(ROOT, dirRel);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((name) => name.endsWith(".js"))
    .sort()
    .map((name) => `${dirRel}/${name}`);
}

function parseStaticImports(source) {
  const specs = [];
  const regex = /^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
  let match;
  while ((match = regex.exec(source)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

// ── 1. Layer DAG & Acyclic Graph ────────────────────────────────────────────
const BACKEND_LAYERS = new Map([
  ["lib/contracts.js", 0],
  ["lib/config-store.js", 1],
  ["lib/session-analytics.js", 1],
  ["lib/prompts.js", 2],
  ["lib/run-store.js", 2],
  ["lib/expert-engine.js", 3],
  ["http-api.js", 4],
  ["index.js", 5],
]);

const CLIENT_LAYERS = new Map([
  ["src/client/react-shim.js", 0],
  ["src/client/host.js", 1],
  ["src/client/ui-kit.js", 1],
  ["src/client/settings-view.js", 2],
  ["src/client/monitor-view.js", 2],
  ["src/client/app.js", 3],
]);

const actualLibFiles = listJsFiles("lib");
const actualClientFiles = listJsFiles("src/client");

for (const file of actualLibFiles) {
  if (!BACKEND_LAYERS.has(file)) {
    fail(`Unclassified module in lib/: ${file} — assign an explicit layer in scripts/arch-check.mjs`);
  }
}
for (const file of actualClientFiles) {
  if (!CLIENT_LAYERS.has(file)) {
    fail(`Unclassified module in src/client/: ${file} — assign an explicit layer in scripts/arch-check.mjs`);
  }
}

const allTrackedFiles = [...BACKEND_LAYERS.keys(), ...CLIENT_LAYERS.keys()];
const localGraph = new Map();

for (const relFile of allTrackedFiles) {
  const absFile = path.join(ROOT, relFile);
  if (!fs.existsSync(absFile)) {
    fail(`Expected module missing: ${relFile}`);
    continue;
  }
  const source = fs.readFileSync(absFile, "utf8");
  const imports = parseStaticImports(source);
  const localDeps = [];

  for (const spec of imports) {
    if (spec.startsWith("node:")) {
      if (relFile === "lib/contracts.js") {
        fail(`Layer 0 purity violation: ${relFile} must not import Node built-in '${spec}'`);
      }
      if (CLIENT_LAYERS.has(relFile)) {
        fail(`Client boundary violation: ${relFile} must not import Node built-in '${spec}'`);
      }
      continue;
    }
    if (!spec.startsWith(".")) {
      if (relFile === "lib/contracts.js") {
        fail(`Layer 0 purity violation: ${relFile} must not import external package '${spec}'`);
      }
      if (CLIENT_LAYERS.has(relFile)) {
        fail(`Client boundary violation: ${relFile} must not import external package '${spec}'`);
      }
      continue;
    }

    const resolved = path.relative(ROOT, path.resolve(path.dirname(absFile), spec)).replaceAll(path.sep, "/");
    localDeps.push(resolved);

    if (BACKEND_LAYERS.has(relFile)) {
      if (!BACKEND_LAYERS.has(resolved)) {
        fail(`Backend boundary violation: ${relFile} cannot import non-backend module ${resolved}`);
      } else {
        const fromLayer = BACKEND_LAYERS.get(relFile);
        const toLayer = BACKEND_LAYERS.get(resolved);
        // Within Layer 1, session-analytics -> config-store (dshRootDir) is allowed; otherwise strictly lower layer.
        const allowedSameLayer = relFile === "lib/session-analytics.js" && resolved === "lib/config-store.js";
        if (toLayer > fromLayer || (toLayer === fromLayer && !allowedSameLayer)) {
          fail(`Layer DAG violation: ${relFile} (L${fromLayer}) must not import ${resolved} (L${toLayer})`);
        }
      }
    } else if (CLIENT_LAYERS.has(relFile)) {
      if (resolved === "lib/contracts.js") continue; // Client may import pure Layer 0 contracts
      if (!CLIENT_LAYERS.has(resolved)) {
        fail(`Client boundary violation: ${relFile} cannot import backend module ${resolved} (only lib/contracts.js allowed)`);
      } else {
        const fromLayer = CLIENT_LAYERS.get(relFile);
        const toLayer = CLIENT_LAYERS.get(resolved);
        if (toLayer >= fromLayer) {
          fail(`Client layer DAG violation: ${relFile} (C${fromLayer}) must not import ${resolved} (C${toLayer})`);
        }
      }
    }
  }
  localGraph.set(relFile, localDeps);
}

// Cycle detection across the entire local module graph
const visiting = new Set();
const visited = new Set();
function detectCycle(node, trail) {
  if (visiting.has(node)) {
    fail(`Circular dependency detected: ${[...trail, node].join(" -> ")}`);
    return;
  }
  if (visited.has(node)) return;
  visiting.add(node);
  for (const next of localGraph.get(node) ?? []) {
    detectCycle(next, [...trail, node]);
  }
  visiting.delete(node);
  visited.add(node);
}
for (const node of localGraph.keys()) detectCycle(node, []);

// ── 2. Layer 0 Purity (`lib/contracts.js`) ──────────────────────────────────
const contractsSrc = readRel("lib/contracts.js");
for (const forbidden of [/\bwindow\./, /\bdocument\./, /\blocalStorage\b/, /\bfetch\(/, /\bprocess\./, /\bBuffer\./]) {
  if (forbidden.test(contractsSrc)) {
    fail(`Layer 0 purity violation: lib/contracts.js references host/browser global matching ${forbidden}`);
  }
}

// ── 3. Single Source of Truth Guards ────────────────────────────────────────
for (const relFile of allTrackedFiles) {
  if (relFile === "lib/contracts.js") continue;
  const src = readRel(relFile);
  if (/["']⚡专家团["']/.test(src)) {
    fail(`SSoT violation: ${relFile} duplicates LABEL_PREFIX literal "⚡专家团" (import LABEL_PREFIX from lib/contracts.js)`);
  }
  if (/Math\.floor\([^)]*\*\s*0\.6\)/.test(src)) {
    fail(`SSoT violation: ${relFile} duplicates step nudge formula (use stepNudgeAt from lib/contracts.js)`);
  }
  if (/dsh-expert-panel\s+0\.\d+/.test(src)) {
    fail(`SSoT violation: ${relFile} hardcodes plugin version string (use PLUGIN_VERSION from lib/config-store.js)`);
  }
}

const httpApiSrc = readRel("http-api.js");
if (/\bexpertChildren\.set\(|\bruns\.set\(|\bmanualControllers\.set\(/.test(httpApiSrc)) {
  fail("State ownership violation: http-api.js must not mutate raw runtime Maps directly (delegate to lib/run-store.js)");
}

// ── 4. Client Bundle Freshness ──────────────────────────────────────────────
const actualClient = fs.existsSync(path.join(ROOT, "client.js")) ? readRel("client.js") : "";
const expectedClient = assembleClientBundle();
if (actualClient !== expectedClient) {
  fail("Bundle freshness violation: client.js is out of sync with lib/contracts.js / src/client/* — run `npm run build:client`");
}

// ── 5. Package Contract & Zero-Dependency Invariant ─────────────────────────
const pkg = JSON.parse(readRel("package.json"));
if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
  fail(`Zero-dependency invariant violated: package.json has dependencies (${Object.keys(pkg.dependencies).join(", ")})`);
}
if (pkg.devDependencies && Object.keys(pkg.devDependencies).length > 0) {
  fail(`Zero-dependency invariant violated: package.json has devDependencies (${Object.keys(pkg.devDependencies).join(", ")})`);
}
const filesList = Array.isArray(pkg.files) ? pkg.files : [];
if (!filesList.includes("lib/*.js")) {
  for (const libFile of actualLibFiles) {
    if (!filesList.includes(libFile)) {
      fail(`Tarball coverage violation: ${libFile} is not covered by package.json#files`);
    }
  }
}
if (filesList.some((entry) => entry.startsWith("src/"))) {
  fail("Tarball hygiene violation: src/ should not be shipped in package.json#files (only compiled client.js ships)");
}

// ── 6. CSS Hygiene (`src/client/panel.css`) ─────────────────────────────────
const css = readRel("src/client/panel.css");
const keyframeNames = new Set();
const keyframeBodies = new Map();
const kfRegex = /@keyframes\s+([a-zA-Z0-9_-]+)\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\}/g;
let kfMatch;
while ((kfMatch = kfRegex.exec(css)) !== null) {
  const [, kfName, kfBodyRaw] = kfMatch;
  const normalizedBody = kfBodyRaw.replace(/\s+/g, " ").trim();
  if (keyframeNames.has(kfName)) {
    fail(`CSS hygiene violation: duplicate @keyframes name '${kfName}' in src/client/panel.css`);
  }
  keyframeNames.add(kfName);
  if (keyframeBodies.has(normalizedBody)) {
    fail(`CSS hygiene violation: @keyframes '${kfName}' duplicates body of '${keyframeBodies.get(normalizedBody)}'`);
  }
  keyframeBodies.set(normalizedBody, kfName);
}
if (/\.ep-input\b/.test(css)) {
  fail("CSS hygiene violation: dead selector '.ep-input' found in src/client/panel.css");
}
if (!/@media\s*\(prefers-reduced-motion:reduce\)[\s\S]*\.ep-spin/.test(css)) {
  fail("Accessibility invariant violation: reduced-motion CSS must preserve gentle .ep-spin animation");
}

// ── Report ──────────────────────────────────────────────────────────────────
if (errors.length > 0) {
  console.error(`arch-check: FAILED (${errors.length} violation${errors.length === 1 ? "" : "s"}):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `arch-check: PASS (${allTrackedFiles.length} modules verified, acyclic DAG, pure L0, fresh client.js, clean CSS & package contract)`,
);
