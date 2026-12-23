import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEBSITE_DIR = path.resolve(__dirname, "../website");

const HTML_PAGES = [
  "index.html",
  "privacy.html",
  "support.html",
  "terms.html",
  "404.html",
];

test("website contains all required pages and static files", () => {
  for (const rel of [
    ...HTML_PAGES,
    "styles.css",
    "robots.txt",
    "sitemap.xml",
    "assets/favicon.svg",
    "assets/logo-128.png",
    "assets/screenshot-popup.png",
    "assets/screenshot-options.png",
    "assets/screenshot-blocking.png",
    "assets/og-cover.png",
  ]) {
    assert.equal(
      fs.existsSync(path.join(WEBSITE_DIR, rel)),
      true,
      `Missing website file: ${rel}`
    );
  }
});

test("website HTML pages are English-only, have no long dashes, and load no external scripts", () => {
  for (const page of HTML_PAGES) {
    const html = fs.readFileSync(path.join(WEBSITE_DIR, page), "utf8");
    assert.equal(
      /[А-Яа-яЁё]/.test(html),
      false,
      `Unexpected Cyrillic text found in website/${page}`
    );
    assert.equal(
      /[–—]/.test(html),
      false,
      `Found en-dash or em-dash in website/${page}`
    );
    assert.equal(
      /<script\b/i.test(html),
      false,
      `Unexpected script tag in static website/${page}`
    );
    assert.match(html, /<html lang="en">/);
  }
});

test("website internal href/src references resolve to existing files", () => {
  for (const page of HTML_PAGES) {
    const html = fs.readFileSync(path.join(WEBSITE_DIR, page), "utf8");
    const matches = html.matchAll(/(?:href|src)="([^"]+)"/g);
    for (const [, rawTarget] of matches) {
      if (
        rawTarget.startsWith("http://") ||
        rawTarget.startsWith("https://") ||
        rawTarget.startsWith("mailto:") ||
        rawTarget.startsWith("#")
      ) {
        continue;
      }
      const cleanPath = rawTarget.split("#", 1)[0].split("?", 1)[0];
      if (!cleanPath) continue;
      const targetFull = path.join(WEBSITE_DIR, cleanPath);
      assert.equal(
        fs.existsSync(targetFull),
        true,
        `Broken relative link "${rawTarget}" in website/${page}`
      );
    }
  }
});

test("all three design variants are complete, English-only, and have valid links", () => {
  const variantsRoot = path.resolve(__dirname, "../website-variants");
  assert.equal(fs.existsSync(path.join(variantsRoot, "index.html")), true);

  for (const variant of ["shadcn", "primer", "swiss"]) {
    const dir = path.join(variantsRoot, variant);
    for (const page of HTML_PAGES) {
      const full = path.join(dir, page);
      assert.equal(fs.existsSync(full), true, `Missing ${variant}/${page}`);
      const html = fs.readFileSync(full, "utf8");
      assert.equal(/[А-Яа-яЁё]/.test(html), false, `Cyrillic found in ${variant}/${page}`);
      assert.equal(/[–—]/.test(html), false, `Long dash found in ${variant}/${page}`);
      const matches = html.matchAll(/(?:href|src)="([^"]+)"/g);
      for (const [, rawTarget] of matches) {
        if (
          rawTarget.startsWith("http://") ||
          rawTarget.startsWith("https://") ||
          rawTarget.startsWith("mailto:") ||
          rawTarget.startsWith("#")
        ) {
          continue;
        }
        const cleanPath = rawTarget.split("#", 1)[0].split("?", 1)[0];
        if (!cleanPath) continue;
        assert.equal(
          fs.existsSync(path.join(dir, cleanPath)),
          true,
          `Broken link "${rawTarget}" in ${variant}/${page}`
        );
      }
    }
  }
});
