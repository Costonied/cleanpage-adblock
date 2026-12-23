import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { loadExtensionMetadata } from "../scripts/build-website.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WEBSITE_DIR = path.resolve(ROOT, "docs");

const ROUTE_PAGES = [
  { file: "index.html", view: "overview" },
  { file: "privacy.html", view: "privacy" },
  { file: "support.html", view: "support" },
  { file: "terms.html", view: "terms" },
];

const ALL_HTML = [...ROUTE_PAGES.map((r) => r.file), "404.html"];

test("website contains all required Primer files and no leftover variants folder", () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, "website-variants")),
    false,
    "Temporary website-variants directory should be removed"
  );

  for (const rel of [
    ...ALL_HTML,
    "favicon.ico",
    "site.webmanifest",
    "vendor/primer.css",
    "custom.css",
    "app.js",
    "robots.txt",
    "sitemap.xml",
    "humans.txt",
    ".nojekyll",
    "CNAME",
    ".well-known/security.txt",
    "assets/favicon.svg",
    "assets/favicon-16x16.png",
    "assets/favicon-32x32.png",
    "assets/apple-touch-icon.png",
    "assets/icon-192.png",
    "assets/icon-512.png",
    "assets/logo-128.png",
    "assets/screenshot-popup.png",
    "assets/screenshot-options.png",
    "assets/og-cover.png",
  ]) {
    assert.equal(
      fs.existsSync(path.join(WEBSITE_DIR, rel)),
      true,
      `Missing website file: ${rel}`
    );
  }

  const manifest = JSON.parse(
    fs.readFileSync(path.join(WEBSITE_DIR, "site.webmanifest"), "utf8")
  );
  assert.equal(manifest.name, "CleanPage AdBlock");
  assert.equal(Array.isArray(manifest.icons) && manifest.icons.length >= 2, true);
  assert.equal(fs.readFileSync(path.join(WEBSITE_DIR, "CNAME"), "utf8").trim(), "cleanpage.isavin.dev");
});

test("website HTML pages are English-only, have no long dashes, and load no external scripts", () => {
  for (const page of ALL_HTML) {
    const html = fs.readFileSync(path.join(WEBSITE_DIR, page), "utf8");
    assert.equal(
      /[А-Яа-яЁё]/.test(html),
      false,
      `Unexpected Cyrillic text found in docs/${page}`
    );
    assert.equal(
      /[–—]/.test(html),
      false,
      `Found en-dash or em-dash in docs/${page}`
    );
    assert.equal(
      /<script[^>]+src=["']https?:\/\//i.test(html),
      false,
      `External script not allowed in docs/${page}`
    );
    assert.match(html, /<html lang="en" data-color-mode="dark" data-dark-theme="dark_dimmed">/);
  }
});

test("each main route preloads all 4 views with only its own view visible initially", () => {
  for (const { file, view } of ROUTE_PAGES) {
    const html = fs.readFileSync(path.join(WEBSITE_DIR, file), "utf8");
    for (const candidate of ROUTE_PAGES) {
      if (candidate.view === view) {
        assert.match(
          html,
          new RegExp(`<section class="cp-view" data-view="${candidate.view}">`),
          `${file} should have active view "${candidate.view}" without hidden attribute`
        );
      } else {
        assert.match(
          html,
          new RegExp(`<section class="cp-view" data-view="${candidate.view}" hidden>`),
          `${file} should preload view "${candidate.view}" with hidden attribute`
        );
      }
    }
  }
});

test("website internal href/src references resolve to existing files", () => {
  for (const page of ALL_HTML) {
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
      assert.equal(
        fs.existsSync(path.join(WEBSITE_DIR, cleanPath)),
        true,
        `Broken relative link "${rawTarget}" in docs/${page}`
      );
    }
  }
});

test("legacy docs/privacy-policy.html redirects cleanly to privacy.html", () => {
  const redirectPath = path.join(WEBSITE_DIR, "privacy-policy.html");
  assert.equal(fs.existsSync(redirectPath), true, "Missing docs/privacy-policy.html redirect");

  const html = fs.readFileSync(redirectPath, "utf8");
  assert.equal(/[А-Яа-яЁё]/.test(html), false, "Unexpected Cyrillic text found in docs/privacy-policy.html");
  assert.equal(/[–—]/.test(html), false, "Found en-dash or em-dash in docs/privacy-policy.html");
  assert.equal(/<script\b/i.test(html), false, "Scripts are not allowed in docs/privacy-policy.html");
  assert.match(html, /<meta\s+http-equiv="refresh"\s+content="0;\s*url=privacy\.html"/i);
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/cleanpage\.isavin\.dev\/privacy\.html"/i);
  assert.match(html, /<a\s+href="privacy\.html">/i);
});

test("website HTML stays synchronized with manifest version and static rule counts", () => {
  const meta = loadExtensionMetadata();
  const indexHtml = fs.readFileSync(path.join(WEBSITE_DIR, "index.html"), "utf8");

  assert.match(indexHtml, new RegExp(`>v${meta.version.replace(/\./g, "\\.")}<`));
  assert.match(indexHtml, new RegExp(`<code>${meta.version.replace(/\./g, "\\.")}</code>`));
  assert.match(indexHtml, new RegExp(`"softwareVersion":"${meta.version.replace(/\./g, "\\.")}"`));
  assert.match(indexHtml, new RegExp(`Bundled Filter Lists \\(${meta.totalRules} static rules\\)`));
  assert.match(indexHtml, new RegExp(`<span class="Counter ml-3">${meta.counts.ads}</span>`));
  assert.match(indexHtml, new RegExp(`<span class="Counter ml-3">${meta.counts.trackers}</span>`));
  assert.match(indexHtml, new RegExp(`<span class="Counter ml-3">${meta.counts.annoyances}</span>`));
  assert.match(indexHtml, new RegExp(`<span class="Counter ml-3">${meta.counts.social}</span>`));
});
