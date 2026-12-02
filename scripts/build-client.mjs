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
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_FILE = path.join(ROOT, "client.js");
const CSS_FILE = path.join(ROOT, "src", "client", "panel.css");

export const CLIENT_SOURCES = [
  "lib/contracts.js",
  "src/client/i18n.js",
  "src/client/host.js",
  "src/client/ui-kit.js",
  "src/client/settings-view.js",
  "src/client/monitor-view.js",
  "src/client/app.js",
];

/**
 * Mask strings, comments, template literals, and nested `{ ... }` blocks with spaces
 * (preserving line breaks) so depth-0 declarations and module directives can be scanned
 * reliably without being fooled by multiline templates or strings.
 */
function maskNonTopLevel(source) {
  const out = [];
  let i = 0;
  const n = source.length;
  let braceDepth = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  const templateBraceStack = [];
  let prevSig = ";"; // last significant non-whitespace char/token for regex disambiguation

  const pushMasked = (ch) => {
    out.push(ch === "\n" ? "\n" : " ");
  };
  const pushRaw = (ch) => {
    out.push(braceDepth === 0 && parenDepth === 0 && bracketDepth === 0 ? ch : ch === "\n" ? "\n" : " ");
  };
  const canStartRegex = (prev) => "([,=:!&|?{};\n~+-*%^<>".includes(prev);

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === "/" && next === "/") {
      while (i < n && source[i] !== "\n") {
        pushMasked(source[i]);
        i += 1;
      }
      continue;
    }
    // Block comment
    if (ch === "/" && next === "*") {
      pushMasked(ch);
      pushMasked(next);
      i += 2;
      while (i < n && !(source[i] === "*" && source[i + 1] === "/")) {
        pushMasked(source[i]);
        i += 1;
      }
      if (i < n) {
        pushMasked(source[i]);
        pushMasked(source[i + 1]);
        i += 2;
      }
      continue;
    }
    // Single or double quoted string
    if (ch === "'" || ch === '"') {
      const quote = ch;
      pushMasked(ch);
      i += 1;
      while (i < n) {
        const c = source[i];
        pushMasked(c);
        i += 1;
        if (c === "\\" && i < n) {
          pushMasked(source[i]);
          i += 1;
          continue;
        }
        if (c === quote) break;
      }
      prevSig = '"';
      continue;
    }
    // Template literal
    if (ch === "`") {
      pushMasked(ch);
      i += 1;
      while (i < n) {
        const c = source[i];
        if (c === "\\" && i + 1 < n) {
          pushMasked(c);
          pushMasked(source[i + 1]);
          i += 2;
          continue;
        }
        if (c === "$" && source[i + 1] === "{") {
          pushMasked(c);
          pushMasked("{");
          i += 2;
          templateBraceStack.push(braceDepth);
          braceDepth += 1;
          prevSig = "{";
          break;
        }
        pushMasked(c);
        i += 1;
        if (c === "`") {
          prevSig = "`";
          break;
        }
      }
      continue;
    }
    // Regex literal
    if (ch === "/" && canStartRegex(prevSig)) {
      pushMasked(ch);
      i += 1;
      let inClass = false;
      while (i < n) {
        const c = source[i];
        pushMasked(c);
        i += 1;
        if (c === "\\" && i < n) {
          pushMasked(source[i]);
          i += 1;
          continue;
        }
        if (c === "[") inClass = true;
        else if (c === "]") inClass = false;
        else if (c === "/" && !inClass) break;
        else if (c === "\n") break;
      }
      while (i < n && /[a-z]/i.test(source[i])) {
        pushMasked(source[i]);
        i += 1;
      }
      prevSig = "/";
      continue;
    }

    if (ch === "(") {
      pushRaw(ch);
      parenDepth += 1;
      prevSig = "(";
      i += 1;
      continue;
    }
    if (ch === ")") {
      parenDepth = Math.max(0, parenDepth - 1);
      pushRaw(ch);
      prevSig = ")";
      i += 1;
      continue;
    }
    if (ch === "[") {
      pushRaw(ch);
      bracketDepth += 1;
      prevSig = "[";
      i += 1;
      continue;
    }
    if (ch === "]") {
      bracketDepth = Math.max(0, bracketDepth - 1);
      pushRaw(ch);
      prevSig = "]";
      i += 1;
      continue;
    }
    if (ch === "{") {
      pushRaw(ch);
      braceDepth += 1;
      prevSig = "{";
      i += 1;
      continue;
    }
    if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      // Returning from `${ ... }` back into template literal body
      if (templateBraceStack.length > 0 && braceDepth === templateBraceStack[templateBraceStack.length - 1]) {
        templateBraceStack.pop();
        pushMasked(ch);
        i += 1;
        while (i < n) {
          const c = source[i];
          if (c === "\\" && i + 1 < n) {
            pushMasked(c);
            pushMasked(source[i + 1]);
            i += 2;
            continue;
          }
          if (c === "$" && source[i + 1] === "{") {
            pushMasked(c);
            pushMasked("{");
            i += 2;
            templateBraceStack.push(braceDepth);
            braceDepth += 1;
            prevSig = "{";
            break;
          }
          pushMasked(c);
          i += 1;
          if (c === "`") {
            prevSig = "`";
            break;
          }
        }
        continue;
      }
      pushRaw(ch);
      prevSig = "}";
      i += 1;
      continue;
    }

    pushRaw(ch);
    if (!/\s/.test(ch)) {
      prevSig = ch;
    }
    i += 1;
  }
  return out.join("");
}

export function stripModuleSyntax(source, relPath = "<memory>") {
  // Validate top-level ESM statements strictly before stripping so unsupported forms
  // fail loudly at build time instead of causing runtime ReferenceErrors.
  const masked = maskNonTopLevel(source);

  if (/^\s*export\s+default\b/m.test(masked)) {
    throw new Error(`build-client: unsupported 'export default' in ${relPath}`);
  }
  if (/^\s*export\s+(?:\*|\{[^}]*\})\s+from\b/m.test(masked)) {
    throw new Error(`build-client: unsupported re-export ('export ... from') in ${relPath}`);
  }
  if (/^\s*import\s+\*\s+as\b/m.test(masked)) {
    throw new Error(`build-client: unsupported namespace import ('import * as') in ${relPath}`);
  }
  if (/^\s*import\s+['"]/m.test(source.replace(/^\s*\/\/.*$/gm, ""))) {
    const bareLines = source.match(/^\s*import\s+['"][^'"]+['"];?/gm);
    if (bareLines) {
      throw new Error(`build-client: unsupported side-effect import in ${relPath}: ${bareLines[0].trim()}`);
    }
  }
  if (/^\s*import\s+[A-Za-z_$][\w$]*\s*(?:,|\bfrom\b)/m.test(masked)) {
    throw new Error(`build-client: unsupported default import in ${relPath}`);
  }

  // Inspect every named import block for forbidden `as` aliases
  const importRegex = /^\s*import\s*\{([\s\S]*?)\}\s*from\s*['"][^'"]+['"];?\s*\n?/gm;
  let match;
  while ((match = importRegex.exec(source)) !== null) {
    if (/\bas\b/.test(match[1])) {
      throw new Error(`build-client: unsupported aliased import ('as') in ${relPath}: ${match[0].trim()}`);
    }
  }

  const stripped = source
    .replace(/^\s*import\s*\{[\s\S]*?\}\s*from\s*['"][^'"]+['"];?\s*\n?/gm, "")
    .replace(/^\s*export\s*\{[\s\S]*?\};?\s*\n?/gm, "")
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, "")
    .trim();

  const postMasked = maskNonTopLevel(stripped);
  if (/^\s*(?:import|export)\b/m.test(postMasked)) {
    throw new Error(`build-client: unstripped or unsupported ESM syntax remains in ${relPath}`);
  }

  return stripped;
}

export function extractTopLevelDeclarations(strippedSource) {
  const masked = maskNonTopLevel(strippedSource);
  const names = [];
  const fnClassRe = /^\s*(?:async\s+)?(?:function\*?|class)\s+([A-Za-z_$][\w$]*)\b/gm;
  let m;
  while ((m = fnClassRe.exec(masked)) !== null) {
    names.push(m[1]);
  }
  const varRe = /^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/gm;
  while ((m = varRe.exec(masked)) !== null) {
    names.push(m[1]);
  }
  return names;
}

function escapeTemplateLiteral(text) {
  return text.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

export function assembleClientBundleFromSources(sourceEntries, cssText) {
  const declared = new Map([
    ["React", "factory wrapper"],
    ["h", "factory wrapper"],
    ["EP_CSS", "src/client/panel.css"],
  ]);

  const cssChunk = `/* ═══ src/client/panel.css ═══ */\nconst EP_CSS = \`\n${escapeTemplateLiteral(cssText.trimEnd())}\n\`;`;
  const chunks = [cssChunk];

  for (const { relPath, raw } of sourceEntries) {
    const stripped = stripModuleSyntax(raw, relPath);
    for (const ident of extractTopLevelDeclarations(stripped)) {
      if (declared.has(ident)) {
        throw new Error(
          `build-client: top-level identifier collision '${ident}' declared in both '${declared.get(ident)}' and '${relPath}'`,
        );
      }
      declared.set(ident, relPath);
    }
    chunks.push(`/* ═══ ${relPath} ═══ */\n${stripped}`);
  }

  // Do NOT indent chunk bodies: keeping chunks unindented guarantees multiline template
  // literals (including EP_CSS) are 100% byte-faithful without injected leading spaces.
  const bundle = [
    "// AUTO-GENERATED from lib/contracts.js + src/client/* — DO NOT EDIT DIRECTLY.",
    "// Run `node scripts/build-client.mjs` (or `npm run build:client`) to regenerate.",
    "window.__ModuleLoader__.load({",
    "  id: 'dsh-expert-panel',",
    "  factory(require) {",
    "    const React = require('react');",
    "    const h = React.createElement;",
    "",
    chunks.join("\n\n"),
    "",
    "    return { inject: ['slots', 'sessions', 'uiWorkspace', 'locale'], apply };",
    "  },",
    "});",
    "",
  ].join("\n");

  // Validate syntax immediately via vm.Script so invalid JS can never be written out.
  new vm.Script(bundle, { filename: "client.js" });
  return bundle;
}

export function assembleClientBundle() {
  const entries = CLIENT_SOURCES.map((relPath) => ({
    relPath,
    raw: fs.readFileSync(path.join(ROOT, relPath), "utf8"),
  }));
  const css = fs.readFileSync(CSS_FILE, "utf8");
  return assembleClientBundleFromSources(entries, css);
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
