#!/usr/bin/env node
/**
 * Zero-dependency deterministic client bundle assembler.
 *
 * Concatenates shared Layer 0 `lib/contracts.js`, ordered `src/client/*.js`
 * modules, and `src/client/panel.css` into the DSH web classic script
 * `client.js` (wrapped in `window.__ModuleLoader__.load(...)`).
 *
 * Usage:
 *   node scripts/build-client.mjs          # regenerate ./client.js
 *   node scripts/build-client.mjs --check  # exit 1 if ./client.js is out of date
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_FILE = path.join(ROOT, "client.js");
const CSS_FILE = path.join(ROOT, "src", "client", "panel.css");

export const CLIENT_SOURCES = [
  "lib/contracts.js",
  "src/client/host.js",
  "src/client/ui-kit.js",
  "src/client/settings-view.js",
  "src/client/monitor-view.js",
  "src/client/app.js",
];

function stripModuleSyntax(source) {
  return source
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*\n?/gm, "")
    .replace(/^\s*export\s*\{[\s\S]*?\};?\s*\n?/gm, "")
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/gm, "")
    .trim();
}

function indent(text, prefix = "    ") {
  return text
    .split("\n")
    .map((line) => (line.length > 0 ? `${prefix}${line}` : ""))
    .join("\n");
}

function escapeTemplateLiteral(text) {
  return text.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

export function assembleClientBundle() {
  const chunks = [];
  for (const relPath of CLIENT_SOURCES) {
    const absPath = path.join(ROOT, relPath);
    const raw = fs.readFileSync(absPath, "utf8");
    const stripped = stripModuleSyntax(raw);
    chunks.push(`/* ═══ ${relPath} ═══ */\n${stripped}`);
  }

  const css = fs.readFileSync(CSS_FILE, "utf8").trimEnd();
  chunks.push(`/* ═══ src/client/panel.css ═══ */\nconst EP_CSS = \`\n${escapeTemplateLiteral(css)}\n\`;`);

  const body = indent(chunks.join("\n\n"), "    ");
  return [
    "// AUTO-GENERATED from lib/contracts.js + src/client/* — DO NOT EDIT DIRECTLY.",
    "// Run `node scripts/build-client.mjs` (or `npm run build:client`) to regenerate.",
    "window.__ModuleLoader__.load({",
    "  id: 'dsh-expert-panel',",
    "  factory(require) {",
    "    const React = require('react');",
    "    const h = React.createElement;",
    "",
    body,
    "",
    "    return { inject: ['slots', 'sessions', 'uiWorkspace'], apply };",
    "  },",
    "});",
    "",
  ].join("\n");
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const checkMode = process.argv.includes("--check");
  const expected = assembleClientBundle();
  if (checkMode) {
    const actual = fs.existsSync(OUTPUT_FILE) ? fs.readFileSync(OUTPUT_FILE, "utf8") : "";
    if (actual !== expected) {
      console.error("build-client: client.js is out of date with lib/contracts.js / src/client/*. Run `npm run build:client`.");
      process.exit(1);
    }
    console.log("build-client: client.js is up to date.");
  } else {
    fs.writeFileSync(OUTPUT_FILE, expected, "utf8");
    const lines = expected.split("\n").length - 1;
    console.log(`build-client: wrote client.js (${lines} lines, ${Buffer.byteLength(expected, "utf8")} bytes)`);
  }
}
