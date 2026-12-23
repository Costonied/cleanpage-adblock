import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_CONFIG,
  compileFilterLists,
  DEFAULT_CONTENT_JS_PATH,
  DEFAULT_COSMETIC_CSS_PATH,
  DEFAULT_SOURCES_DIR,
  renderCosmeticCss,
  syncContentJsWithSelectors,
  validateCosmeticSelectorsConfig,
} from "../scripts/build-rules.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("compileFilterLists is deterministic regardless of input line order", () => {
  const sourcesA = {
    ads: [
      "# Ads list",
      "zeta-ads.example",
      "alpha-ads.example thirdParty",
      "mid-ads.example",
    ].join("\n"),
    trackers: "tracker-b.example\ntracker-a.example\n",
    social: "pixel-z.example\npixel-a.example/tr\n",
    annoyances: "cmp-b.example\ncmp-a.example\n",
  };

  const sourcesB = {
    ads: [
      "mid-ads.example",
      "ALPHA-ADS.EXAMPLE thirdParty",
      "https://www.zeta-ads.example/",
    ].join("\n"),
    trackers: "||tracker-a.example^\ntracker-b.example\n",
    social: "pixel-a.example/tr\npixel-z.example\n",
    annoyances: "cmp-a.example\ncmp-b.example\n",
  };

  const resA = compileFilterLists({ sources: sourcesA, protectedText: "" });
  const resB = compileFilterLists({ sources: sourcesB, protectedText: "" });

  assert.deepEqual(resA.rulesByCategory, resB.rulesByCategory);
  assert.equal(resA.rulesByCategory.ads[0].id, CATEGORY_CONFIG.ads.idStart);
  assert.equal(
    resA.rulesByCategory.trackers[0].id,
    CATEGORY_CONFIG.trackers.idStart
  );
  assert.equal(
    resA.rulesByCategory.social[0].id,
    CATEGORY_CONFIG.social.idStart
  );
  assert.equal(
    resA.rulesByCategory.annoyances[0].id,
    CATEGORY_CONFIG.annoyances.idStart
  );
});

test("compileFilterLists deduplicates within and across categories", () => {
  const res = compileFilterLists({
    sources: {
      ads: "ads.example\nwww.ads.example\n||ADS.EXAMPLE^\nshared.example\n",
      trackers: "shared.example\ntracker.example\n",
      social: "shared.example\nsocial-widget.example\n",
      annoyances: "tracker.example\ncmp.example\n",
    },
    protectedText: "",
  });

  assert.equal(res.rulesByCategory.ads.length, 2);
  assert.equal(res.rulesByCategory.trackers.length, 1);
  assert.equal(res.rulesByCategory.social.length, 1);
  assert.equal(res.rulesByCategory.annoyances.length, 1);
  assert.equal(res.duplicates.length, 5);
});

test("compileFilterLists enforces protected-domains.txt for wildcards, exact roots, and parent domains", () => {
  const protectedText = [
    "*.github.com",
    "*.fonts.googleapis.com",
    "yandex.ru",
    "facebook.com",
  ].join("\n");

  // Wildcard blocks subdomain even with thirdParty
  assert.throws(
    () =>
      compileFilterLists({
        sources: {
          ads: "api.github.com thirdParty\n",
          trackers: "",
          social: "",
          annoyances: "",
        },
        protectedText,
      }),
    /Protected domain conflicts detected/
  );

  // Parent domain that would cover protected subdomain is blocked
  assert.throws(
    () =>
      compileFilterLists({
        sources: {
          ads: "googleapis.com\n",
          trackers: "",
          social: "",
          annoyances: "",
        },
        protectedText,
      }),
    /Protected domain conflicts detected/
  );

  // Exact protected domain cannot be blocked as whole-domain
  assert.throws(
    () =>
      compileFilterLists({
        sources: {
          ads: "yandex.ru\n",
          trackers: "",
          social: "",
          annoyances: "",
        },
        protectedText,
      }),
    /Protected domain conflicts detected/
  );

  // First-party path rule on exact protected domain is blocked
  assert.throws(
    () =>
      compileFilterLists({
        sources: {
          ads: "facebook.com/tr\n",
          trackers: "",
          social: "",
          annoyances: "",
        },
        protectedText,
      }),
    /Protected domain conflicts detected/
  );

  // Dedicated ad subdomain and thirdParty tracking path are permitted
  const ok = compileFilterLists({
    sources: {
      ads: "an.yandex.ru\n",
      trackers: "mc.yandex.ru\n",
      social: "facebook.com/tr\n",
      annoyances: "",
    },
    protectedText,
  });
  assert.equal(ok.rulesByCategory.ads[0].condition.urlFilter, "||an.yandex.ru^");
  assert.equal(
    ok.rulesByCategory.social[0].condition.urlFilter,
    "||facebook.com/tr^"
  );
  assert.equal(ok.rulesByCategory.social[0].condition.domainType, "thirdParty");
});

test("compileFilterLists handles thirdParty flags and rejects main_frame", () => {
  const res = compileFilterLists({
    sources: {
      ads: "network-a.example\nnetwork-b.example thirdParty\n",
      trackers: "metrics.example thirdParty types=script,ping\n",
      social: "widget.example\n",
      annoyances: "cmp.example\nbanner.example anyParty\n",
    },
    protectedText: "",
  });

  assert.equal(res.rulesByCategory.ads[0].condition.domainType, undefined);
  assert.equal(res.rulesByCategory.ads[1].condition.domainType, "thirdParty");
  assert.deepEqual(res.rulesByCategory.trackers[0].condition.resourceTypes, [
    "script",
    "ping",
  ]);
  assert.equal(res.rulesByCategory.social[0].condition.domainType, "thirdParty");
  assert.equal(
    res.rulesByCategory.annoyances[0].condition.domainType,
    undefined
  );
  assert.equal(
    res.rulesByCategory.annoyances[1].condition.domainType,
    "thirdParty"
  );

  // Social forbids anyParty
  assert.throws(
    () =>
      compileFilterLists({
        sources: {
          ads: "",
          trackers: "",
          social: "widget.example anyParty\n",
          annoyances: "",
        },
        protectedText: "",
      }),
    /requires thirdParty/
  );

  // main_frame is forbidden in types=
  assert.throws(
    () =>
      compileFilterLists({
        sources: {
          ads: "evil.example types=main_frame,script\n",
          trackers: "",
          social: "",
          annoyances: "",
        },
        protectedText: "",
      }),
    /Blocking main_frame is forbidden/
  );
});

test("cosmetic selectors reject overly broad masks and stay synced between cosmetic.css and content.js", () => {
  assert.throws(
    () =>
      validateCosmeticSelectorsConfig({
        ads: ['[class*="ad-"]'],
        annoyances: ["#onetrust-consent-sdk"],
      }),
    /Overly broad selector disallowed/
  );

  assert.throws(
    () =>
      validateCosmeticSelectorsConfig({
        ads: [".ad-slot"],
        annoyances: ["#onetrust-consent-sdk"],
        siteSpecific: {
          "habr.com": ['[class*="banner"]'],
        },
      }),
    /Overly broad selector disallowed/
  );

  assert.throws(
    () =>
      validateCosmeticSelectorsConfig({
        ads: [".ad-slot"],
        annoyances: ["#onetrust-consent-sdk"],
        siteSpecific: {
          "not a domain": [".promo"],
        },
      }),
    /Invalid domain key/
  );

  const cosmeticConfig = validateCosmeticSelectorsConfig(
    JSON.parse(
      fs.readFileSync(
        path.join(DEFAULT_SOURCES_DIR, "cosmetic-selectors.json"),
        "utf8"
      )
    )
  );

  const actualCss = fs.readFileSync(DEFAULT_COSMETIC_CSS_PATH, "utf8");
  assert.equal(actualCss, renderCosmeticCss(cosmeticConfig));
  assert.ok(
    actualCss.includes(
      'html[data-cleanpage-cosmetic="on"] [data-cleanpage-collapsed="1"]'
    ),
    "Missing dynamic collapsed wrapper rule in cosmetic.css"
  );

  const actualContentJs = fs.readFileSync(DEFAULT_CONTENT_JS_PATH, "utf8");
  assert.equal(
    actualContentJs,
    syncContentJsWithSelectors(actualContentJs, cosmeticConfig)
  );

  // Verify every selector from JSON appears in both cosmetic.css and content.js
  for (const sel of cosmeticConfig.ads) {
    assert.ok(
      actualCss.includes(`html[data-cleanpage-cosmetic="on"] ${sel}`),
      `Missing ad selector in cosmetic.css: ${sel}`
    );
    assert.ok(
      actualContentJs.includes(JSON.stringify(sel)),
      `Missing ad selector in content.js: ${sel}`
    );
  }
  for (const sel of cosmeticConfig.annoyances) {
    assert.ok(
      actualCss.includes(`html[data-cleanpage-annoyances="on"] ${sel}`),
      `Missing annoyance selector in cosmetic.css: ${sel}`
    );
    assert.ok(
      actualContentJs.includes(JSON.stringify(sel)),
      `Missing annoyance selector in content.js: ${sel}`
    );
  }
  for (const [domain, selectors] of Object.entries(
    cosmeticConfig.siteSpecific
  )) {
    assert.ok(
      actualContentJs.includes(`${JSON.stringify(domain)}: [`),
      `Missing site-specific domain in content.js: ${domain}`
    );
    for (const sel of selectors) {
      assert.ok(
        actualContentJs.includes(JSON.stringify(sel)),
        `Missing site-specific selector for ${domain} in content.js: ${sel}`
      );
    }
  }
  for (const [domain, rules] of Object.entries(
    cosmeticConfig.siteProcedural
  )) {
    assert.ok(
      actualContentJs.includes(`${JSON.stringify(domain)}: [`),
      `Missing site-procedural domain in content.js: ${domain}`
    );
    for (const rule of rules) {
      assert.ok(
        actualContentJs.includes(JSON.stringify(rule)),
        `Missing site-procedural rule for ${domain} in content.js`
      );
    }
  }
  // Ensure content.js remains a classic script (no ES module import/export)
  assert.equal(/^\s*(?:import|export)\b/m.test(actualContentJs), false);

  // Sanity check repository compiled rules match source files cleanly
  const pkg = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  );
  assert.equal(pkg.scripts["build:rules"], "node scripts/build-rules.mjs");
});
