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
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { CLIENT_SOURCES, assembleClientBundle } from "./build-client.mjs";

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

function stripComments(source) {
  const out = [];
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === "/" && next === "/") {
      while (i < n && source[i] !== "\n") {
        out.push(" ");
        i += 1;
      }
      continue;
    }
    if (ch === "/" && next === "*") {
      out.push(" ", " ");
      i += 2;
      while (i < n && !(source[i] === "*" && source[i + 1] === "/")) {
        out.push(source[i] === "\n" ? "\n" : " ");
        i += 1;
      }
      if (i < n) {
        out.push(" ", " ");
        i += 2;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      out.push(ch);
      i += 1;
      while (i < n) {
        const c = source[i];
        out.push(c);
        i += 1;
        if (c === "\\" && i < n) {
          out.push(source[i]);
          i += 1;
          continue;
        }
        if (c === quote) break;
      }
      continue;
    }
    out.push(ch);
    i += 1;
  }
  return out.join("");
}

function parseModuleSpecifiers(source) {
  const clean = stripComments(source);
  const specs = [];
  const patterns = [
    /^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm,
    /^\s*export\s+(?:\*(?:\s+as\s+\w+)?|\{[\s\S]*?\})\s+from\s+['"]([^'"]+)['"]/gm,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const regex of patterns) {
    let match;
    while ((match = regex.exec(clean)) !== null) {
      specs.push(match[1]);
    }
  }
  return specs;
}

const NPM_ALWAYS_PACKED = new Set(["package.json"]);

function isCoveredByPackageFiles(relTarget, filesList) {
  const normalized = relTarget.replace(/^\.\//, "");
  if (NPM_ALWAYS_PACKED.has(normalized)) return true;
  for (const pattern of filesList) {
    const clean = pattern.replace(/^\.\//, "");
    if (clean === normalized) return true;
    if (clean.includes("*")) {
      const escaped = clean.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]+");
      if (new RegExp(`^${escaped}$`).test(normalized)) return true;
    } else if (clean.endsWith("/") && normalized.startsWith(clean)) {
      return true;
    }
  }
  return false;
}

function exportTargetExists(cleanTarget) {
  if (!cleanTarget.includes("*")) {
    return fs.existsSync(path.join(ROOT, cleanTarget));
  }
  const dir = path.dirname(cleanTarget);
  const basePattern = path.basename(cleanTarget);
  const absDir = path.join(ROOT, dir);
  if (!fs.existsSync(absDir)) return false;
  const regex = new RegExp(`^${basePattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]+")}$`);
  return fs.readdirSync(absDir).some((name) => regex.test(name));
}

// ── 1. Layer DAG & Acyclic Graph ────────────────────────────────────────────
const BACKEND_LAYERS = new Map([
  ["lib/contracts.js", 0],
  ["lib/config-store.js", 1],
  ["lib/session-analytics.js", 1],
  ["lib/model-catalog.js", 2],
  ["lib/prompts.js", 2],
  ["lib/run-store.js", 2],
  ["lib/expert-engine.js", 3],
  ["http-api.js", 4],
  ["index.js", 5],
]);

const CLIENT_LAYERS = new Map([
  ["src/client/react-shim.js", 0],
  ["src/client/i18n.js", 1],
  ["src/client/host.js", 2],
  ["src/client/ui-kit.js", 2],
  ["src/client/settings-view.js", 3],
  ["src/client/monitor-view.js", 3],
  ["src/client/app.js", 4],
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
  const imports = parseModuleSpecifiers(source);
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

// Verify CLIENT_SOURCES covers every non-shim client module in valid topological order
const expectedBundleSources = new Set([
  "lib/contracts.js",
  ...[...CLIENT_LAYERS.keys()].filter((f) => f !== "src/client/react-shim.js"),
]);
const sourceIndex = new Map();
for (let i = 0; i < CLIENT_SOURCES.length; i++) {
  const rel = CLIENT_SOURCES[i];
  if (sourceIndex.has(rel)) {
    fail(`Bundle order violation: duplicate entry '${rel}' in CLIENT_SOURCES`);
  }
  sourceIndex.set(rel, i);
  if (!expectedBundleSources.has(rel)) {
    fail(`Bundle coverage violation: unexpected entry '${rel}' in CLIENT_SOURCES`);
  }
}
for (const expectedRel of expectedBundleSources) {
  if (!sourceIndex.has(expectedRel)) {
    fail(`Bundle coverage violation: module '${expectedRel}' is missing from CLIENT_SOURCES`);
  }
}
for (const rel of CLIENT_SOURCES) {
  const fromIdx = sourceIndex.get(rel);
  for (const dep of localGraph.get(rel) ?? []) {
    if (dep === "src/client/react-shim.js") continue;
    const depIdx = sourceIndex.get(dep);
    if (depIdx === undefined || depIdx >= fromIdx) {
      fail(`Bundle order violation: '${rel}' imports '${dep}' which must appear earlier in CLIENT_SOURCES`);
    }
  }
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
for (const forbidden of [
  /\bwindow\./,
  /\bdocument\./,
  /\blocalStorage\b/,
  /\bfetch\(/,
  /\bprocess\./,
  /\bBuffer\./,
  /\bglobalThis\./,
  /\bnavigator\./,
  /\bself\./,
]) {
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
  if (/\bargon\b/i.test(src)) {
    fail(`Deprecation violation: ${relFile} references removed legacy 'argon' alias`);
  }
}

const httpApiSrc = readRel("http-api.js");
if (/\bexpertChildren\.set\(|\bruns\.set\(|\bmanualControllers\.set\(/.test(httpApiSrc)) {
  fail("State ownership violation: http-api.js must not mutate raw runtime Maps directly (delegate to lib/run-store.js)");
}
if (/^\s*export\s*\{/m.test(httpApiSrc)) {
  fail("Canonical module violation: http-api.js must not re-export lib/* helpers (import directly from lib/)");
}

// ── 4. Client Bundle Freshness & Runtime Load Verification ──────────────────
const actualClient = fs.existsSync(path.join(ROOT, "client.js")) ? readRel("client.js") : "";
let expectedClient = "";
try {
  expectedClient = assembleClientBundle();
} catch (error) {
  fail(`Bundle build error: ${error instanceof Error ? error.message : String(error)}`);
}
if (expectedClient && actualClient !== expectedClient) {
  fail("Bundle freshness violation: client.js is out of sync with lib/contracts.js / src/client/* — run `npm run build:client`");
}
if (actualClient) {
  try {
    let loadedModule = null;
    const sandbox = {
      window: {
        __ModuleLoader__: {
          load(spec) {
            loadedModule = spec;
          },
        },
      },
      console,
      setTimeout,
      clearTimeout,
      URL,
    };
    vm.runInNewContext(actualClient, sandbox, { filename: "client.js" });
    if (!loadedModule || loadedModule.id !== "dsh-expert-panel" || typeof loadedModule.factory !== "function") {
      fail("Bundle runtime violation: client.js did not register id 'dsh-expert-panel' with a factory function");
    } else {
      const stubReact = {
        createElement: () => null,
        Fragment: Symbol.for("react.fragment"),
        memo: (fn) => fn,
      };
      const exported = loadedModule.factory((dep) => {
        if (dep === "react") return stubReact;
        throw new Error(`Unexpected client require('${dep}')`);
      });
      if (!exported || !Array.isArray(exported.inject) || typeof exported.apply !== "function") {
        fail("Bundle runtime violation: client.js factory must return { inject: [...], apply }");
      }
    }
  } catch (error) {
    fail(`Bundle runtime evaluation failed: ${error instanceof Error ? error.message : String(error)}`);
  }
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
const collectExportTargets = (node, targets = []) => {
  if (typeof node === "string") targets.push(node);
  else if (node && typeof node === "object") {
    for (const val of Object.values(node)) collectExportTargets(val, targets);
  }
  return targets;
};
for (const target of collectExportTargets(pkg.exports)) {
  const cleanTarget = target.replace(/^\.\//, "");
  if (!exportTargetExists(cleanTarget)) {
    fail(`Package exports violation: target '${target}' does not exist on disk`);
  }
  if (!isCoveredByPackageFiles(cleanTarget, filesList)) {
    fail(`Package exports violation: target '${target}' is not covered by package.json#files`);
  }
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
  `arch-check: PASS (${allTrackedFiles.length} modules verified, acyclic DAG, pure L0, fresh+loadable client.js, clean CSS & package contract)`,
);
