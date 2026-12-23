import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { validateExtension } from "../scripts/validate-extension.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("extension manifest, rulesets, icons, and locales pass validation", () => {
  const result = validateExtension();
  assert.equal(result.ok, true, `Validation errors:\n${result.errors.join("\n")}`);
  assert.equal(result.stats.rulesetsCount, 4);
  assert.ok(result.stats.totalStaticRules >= 500);
});

test("manifest keeps minimal v1.0 permissions and declares homepage_url", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, "extension/manifest.json"), "utf8")
  );
  assert.equal(manifest.homepage_url, "https://cleanpage.isavin.dev/");
  assert.deepEqual(manifest.permissions, [
    "declarativeNetRequest",
    "declarativeNetRequestFeedback",
    "storage",
    "tabs",
  ]);
});

test("UI locale messages contain only short dashes (no en-dash or em-dash)", () => {
  for (const locale of ["en", "ru"]) {
    const raw = fs.readFileSync(
      path.join(ROOT, `extension/_locales/${locale}/messages.json`),
      "utf8"
    );
    assert.equal(
      /[–—]/.test(raw),
      false,
      `Found en-dash or em-dash in ${locale} locale`
    );
  }
});
