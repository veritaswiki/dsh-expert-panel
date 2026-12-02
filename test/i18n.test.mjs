import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  EN_DICT,
  I18N_NS,
  ZH,
  createTranslator,
  registerI18n,
} from "../src/client/i18n.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UI_FILES = [
  "src/client/app.js",
  "src/client/settings-view.js",
  "src/client/monitor-view.js",
  "src/client/ui-kit.js",
  "src/client/host.js",
];

function literalKeys() {
  const keys = new Set();
  for (const rel of UI_FILES) {
    const source = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const match of source.matchAll(/\bt\(\s*'((?:\\.|[^'\\])*)'/g)) {
      keys.add(match[1].replace(/\\'/g, "'"));
    }
    for (const match of source.matchAll(/\btranslate\(\s*'((?:\\.|[^'\\])*)'/g)) {
      keys.add(match[1].replace(/\\'/g, "'"));
    }
    for (const match of source.matchAll(/\btemplate\(t,\s*'((?:\\.|[^'\\])*)'/g)) {
      keys.add(match[1].replace(/\\'/g, "'"));
    }
  }
  return keys;
}

test("every literal UI translation key has a complete English dictionary entry", () => {
  const keys = literalKeys();
  assert.ok(keys.size > 200, `expected a broad dictionary, found ${keys.size} keys`);
  const missing = [...keys].filter((key) => !(key in EN_DICT)).sort();
  assert.deepEqual(missing, [], `missing English translations: ${missing.join(" | ")}`);

  // A few stage-prefix templates are intentionally identical in both languages.
  const sameByDesign = new Set(["② {label}", "③ {label}"]);
  const untranslated = [...keys].filter(
    (key) => EN_DICT[key].trim() === "" || (EN_DICT[key] === key && !sameByDesign.has(key)),
  );
  assert.deepEqual(untranslated, [], `English dictionary still mirrors Chinese: ${untranslated.join(" | ")}`);

  for (const key of keys) {
    assert.equal(ZH[key], key, `Chinese dictionary must be the identity for ${key}`);
  }
});

test("createTranslator falls back to placeholder interpolation without a locale service", () => {
  const t = createTranslator(undefined);
  assert.equal(t("已发现 {count} 个可选模型", { count: 4 }), "已发现 4 个可选模型");
  assert.equal(t("未知键 {value}", { value: "x" }), "未知键 x");
});

test("createTranslator binds this plugin's namespace and follows the live locale", () => {
  const seen = [];
  const locale = {
    bind(namespace) {
      seen.push(namespace);
      return (key, params) => `EN:${key}:${params?.count ?? ""}`;
    },
  };
  const t = createTranslator(locale);
  assert.equal(t("已发现 {count} 个可选模型", { count: 2 }), "EN:已发现 {count} 个可选模型:2");
  assert.deepEqual(seen, [I18N_NS]);
});

test("registerI18n registers both baseline dictionaries and is safe without a locale service", () => {
  const calls = [];
  const dispose = () => {};
  const ctx = {
    locale: {
      register(namespace, dictionaries) {
        calls.push({ namespace, dictionaries });
        return dispose;
      },
    },
  };
  assert.equal(registerI18n(ctx), dispose);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].namespace, I18N_NS);
  assert.equal(calls[0].dictionaries.zh, ZH);
  assert.equal(calls[0].dictionaries.en, EN_DICT);
  assert.equal(registerI18n({})(), undefined);
});
