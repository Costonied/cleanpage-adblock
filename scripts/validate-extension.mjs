import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_CONFIG,
  DEFAULT_CONTENT_JS_PATH,
  DEFAULT_COSMETIC_CSS_PATH,
  DEFAULT_SOURCES_DIR,
  extractTargetFromUrlFilter,
  findProtectedConflict,
  parseProtectedDomains,
  renderCosmeticCss,
  syncContentJsWithSelectors,
  validateCosmeticSelectorsConfig,
} from "./build-rules.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const EXT_DIR = path.join(ROOT, "extension");

export const MAX_NUMBER_OF_STATIC_RULES = 30000;
export const MAX_NUMBER_OF_STATIC_RULESETS = 100;
export const MAX_NUMBER_OF_ENABLED_STATIC_RULESETS = 50;

const VALID_RESOURCE_TYPES = new Set([
  "main_frame",
  "sub_frame",
  "stylesheet",
  "script",
  "image",
  "font",
  "object",
  "xmlhttprequest",
  "ping",
  "csp_report",
  "media",
  "websocket",
  "webtransport",
  "webbundle",
  "other",
]);

const VALID_ACTIONS = new Set([
  "block",
  "redirect",
  "allow",
  "upgradeScheme",
  "modifyHeaders",
  "allowAllRequests",
]);

export function validateExtension() {
  const errors = [];

  const manifestPath = path.join(EXT_DIR, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error("manifest.json not found");
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  if (manifest.manifest_version !== 3) {
    errors.push("manifest_version must be 3");
  }

  if (!/^\d+\.\d+\.\d+$/.test(manifest.version || "")) {
    errors.push(`Invalid version format: ${manifest.version}`);
  }

  // Check icons
  for (const [size, relPath] of Object.entries(manifest.icons || {})) {
    const full = path.join(EXT_DIR, relPath);
    if (!fs.existsSync(full)) {
      errors.push(`Missing icon (${size}): ${relPath}`);
    }
  }

  // Check popup, options, service worker, content scripts
  const requiredPaths = [
    manifest.action?.default_popup,
    manifest.background?.service_worker,
    manifest.options_ui?.page,
    ...(manifest.content_scripts || []).flatMap((cs) => [
      ...(cs.js || []),
      ...(cs.css || []),
    ]),
  ].filter(Boolean);

  for (const relPath of requiredPaths) {
    const full = path.join(EXT_DIR, relPath);
    if (!fs.existsSync(full)) {
      errors.push(`Missing referenced file: ${relPath}`);
    }
  }

  // Load protected domains for rule safety checks
  const protectedPath = path.join(DEFAULT_SOURCES_DIR, "protected-domains.txt");
  let protectedEntries = [];
  if (fs.existsSync(protectedPath)) {
    try {
      protectedEntries = parseProtectedDomains(
        fs.readFileSync(protectedPath, "utf8")
      );
    } catch (err) {
      errors.push(`Failed to parse protected-domains.txt: ${err.message}`);
    }
  } else {
    errors.push("Missing data/filter-sources/protected-domains.txt");
  }

  // Check DNR static rulesets
  const rulesets = manifest.declarative_net_request?.rule_resources || [];
  if (rulesets.length === 0) {
    errors.push("No declarative_net_request.rule_resources defined");
  }
  if (rulesets.length > MAX_NUMBER_OF_STATIC_RULESETS) {
    errors.push(
      `Static rulesets count (${rulesets.length}) exceeds Chrome DNR limit (${MAX_NUMBER_OF_STATIC_RULESETS})`
    );
  }
  const enabledRulesetsCount = rulesets.filter((rs) => rs.enabled).length;
  if (enabledRulesetsCount > MAX_NUMBER_OF_ENABLED_STATIC_RULESETS) {
    errors.push(
      `Enabled static rulesets count (${enabledRulesetsCount}) exceeds Chrome DNR limit (${MAX_NUMBER_OF_ENABLED_STATIC_RULESETS})`
    );
  }

  let totalStaticRules = 0;
  const rulesByRuleset = {};
  const globalSeenUrlFilters = new Map();
  const globalSeenIds = new Map();

  for (const rs of rulesets) {
    const full = path.join(EXT_DIR, rs.path);
    if (!fs.existsSync(full)) {
      errors.push(`Missing ruleset file: ${rs.path}`);
      continue;
    }

    const rules = JSON.parse(fs.readFileSync(full, "utf8"));
    if (!Array.isArray(rules) || rules.length === 0) {
      errors.push(`Ruleset ${rs.id} must be a non-empty JSON array`);
      continue;
    }

    const catConfig = CATEGORY_CONFIG[rs.id];
    const seenIds = new Set();

    for (const rule of rules) {
      if (!Number.isInteger(rule.id) || rule.id < 1) {
        errors.push(`Ruleset ${rs.id}: invalid rule id ${rule.id}`);
      } else {
        if (seenIds.has(rule.id)) {
          errors.push(`Ruleset ${rs.id}: duplicate rule id ${rule.id}`);
        } else {
          seenIds.add(rule.id);
        }

        if (globalSeenIds.has(rule.id)) {
          errors.push(
            `Duplicate rule id ${rule.id} across rulesets "${globalSeenIds.get(rule.id)}" and "${rs.id}"`
          );
        } else {
          globalSeenIds.set(rule.id, rs.id);
        }

        if (
          catConfig &&
          (rule.id < catConfig.idStart || rule.id > catConfig.idEnd)
        ) {
          errors.push(
            `Ruleset ${rs.id}: rule id ${rule.id} outside expected range ${catConfig.idStart}..${catConfig.idEnd}`
          );
        }
      }

      if (!VALID_ACTIONS.has(rule.action?.type)) {
        errors.push(
          `Ruleset ${rs.id} rule ${rule.id}: invalid action ${rule.action?.type}`
        );
      }

      const cond = rule.condition || {};
      if (typeof cond.urlFilter !== "string" || cond.urlFilter.length === 0) {
        errors.push(`Ruleset ${rs.id} rule ${rule.id}: missing urlFilter`);
      } else {
        if (!/^[\x20-\x7E]+$/.test(cond.urlFilter)) {
          errors.push(
            `Ruleset ${rs.id} rule ${rule.id}: non-ASCII urlFilter "${cond.urlFilter}"`
          );
        }

        const normalizedFilterKey = cond.urlFilter.toLowerCase();
        if (globalSeenUrlFilters.has(normalizedFilterKey)) {
          errors.push(
            `Duplicate urlFilter "${cond.urlFilter}" in ruleset "${rs.id}" (already defined in "${globalSeenUrlFilters.get(normalizedFilterKey)}")`
          );
        } else {
          globalSeenUrlFilters.set(normalizedFilterKey, rs.id);
        }

        if (rule.action?.type === "block" && protectedEntries.length > 0) {
          const target = extractTargetFromUrlFilter(cond.urlFilter);
          if (target) {
            const conflict = findProtectedConflict(
              {
                host: target.host,
                path: target.path,
                domainType: cond.domainType,
              },
              protectedEntries
            );
            if (conflict) {
              errors.push(
                `Ruleset ${rs.id} rule ${rule.id}: urlFilter "${cond.urlFilter}" conflicts with protected domain "${conflict}"`
              );
            }
          }
        }
      }

      if (rs.id === "social" && cond.domainType !== "thirdParty") {
        errors.push(
          `Ruleset social rule ${rule.id}: must set domainType "thirdParty"`
        );
      }

      if (rule.action?.type === "block") {
        if (
          !Array.isArray(cond.resourceTypes) ||
          cond.resourceTypes.length === 0
        ) {
          errors.push(
            `Ruleset ${rs.id} rule ${rule.id}: blocking rule must explicitly list resourceTypes (excluding main_frame)`
          );
        } else if (cond.resourceTypes.includes("main_frame")) {
          errors.push(
            `Ruleset ${rs.id} rule ${rule.id}: blocking main_frame is forbidden`
          );
        }
      }

      if (Array.isArray(cond.resourceTypes)) {
        for (const rt of cond.resourceTypes) {
          if (!VALID_RESOURCE_TYPES.has(rt)) {
            errors.push(
              `Ruleset ${rs.id} rule ${rule.id}: invalid resourceType "${rt}"`
            );
          }
        }
      }
    }

    rulesByRuleset[rs.id] = rules.length;
    totalStaticRules += rules.length;
  }

  if (totalStaticRules > MAX_NUMBER_OF_STATIC_RULES) {
    errors.push(
      `Total static rules (${totalStaticRules}) exceeds Chrome DNR guaranteed limit (${MAX_NUMBER_OF_STATIC_RULES})`
    );
  }

  // Check cosmetic selectors source & sync with cosmetic.css and content.js
  const cosmeticJsonPath = path.join(
    DEFAULT_SOURCES_DIR,
    "cosmetic-selectors.json"
  );
  if (fs.existsSync(cosmeticJsonPath)) {
    try {
      const cosmeticConfig = validateCosmeticSelectorsConfig(
        JSON.parse(fs.readFileSync(cosmeticJsonPath, "utf8"))
      );
      const expectedCss = renderCosmeticCss(cosmeticConfig);
      const actualCss = fs.readFileSync(DEFAULT_COSMETIC_CSS_PATH, "utf8");
      if (actualCss !== expectedCss) {
        errors.push(
          "extension/src/content/cosmetic.css is out of sync with data/filter-sources/cosmetic-selectors.json (run npm run build:rules)"
        );
      }

      const actualContentJs = fs.readFileSync(DEFAULT_CONTENT_JS_PATH, "utf8");
      const expectedContentJs = syncContentJsWithSelectors(
        actualContentJs,
        cosmeticConfig
      );
      if (actualContentJs !== expectedContentJs) {
        errors.push(
          "extension/src/content/content.js selectors are out of sync with data/filter-sources/cosmetic-selectors.json (run npm run build:rules)"
        );
      }
    } catch (err) {
      errors.push(`Cosmetic selectors validation failed: ${err.message}`);
    }
  } else {
    errors.push("Missing data/filter-sources/cosmetic-selectors.json");
  }

  // Check locales parity and CWS limits
  const enMessages = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, "_locales/en/messages.json"), "utf8")
  );
  const ruMessages = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, "_locales/ru/messages.json"), "utf8")
  );

  for (const key of Object.keys(enMessages)) {
    if (!ruMessages[key]?.message) {
      errors.push(`Missing RU locale key: ${key}`);
    }
  }
  for (const key of Object.keys(ruMessages)) {
    if (!enMessages[key]?.message) {
      errors.push(`Missing EN locale key: ${key}`);
    }
  }

  if ((enMessages.extDescription?.message || "").length > 132) {
    errors.push(
      `EN extDescription exceeds Chrome Web Store 132 char limit (${enMessages.extDescription.message.length})`
    );
  }
  if ((ruMessages.extDescription?.message || "").length > 132) {
    errors.push(
      `RU extDescription exceeds Chrome Web Store 132 char limit (${ruMessages.extDescription.message.length})`
    );
  }

  // Ensure no remote scripts or eval in extension JS/HTML (Chrome Web Store MV3 policy)
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(js|html)$/.test(entry.name)) {
        const content = fs.readFileSync(full, "utf8");
        if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(content)) {
          errors.push(`Disallowed dynamic code execution in ${full}`);
        }
        if (/<script[^>]+src=["']https?:\/\//i.test(content)) {
          errors.push(`Disallowed remote script tag in ${full}`);
        }
      }
    }
  };
  walk(path.join(EXT_DIR, "src"));

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      version: manifest.version,
      rulesetsCount: rulesets.length,
      totalStaticRules,
      rulesByRuleset,
      localeKeys: Object.keys(enMessages).length,
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = validateExtension();
  if (!result.ok) {
    console.error("Extension validation FAILED:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `Extension validation PASSED (v${result.stats.version}, ${result.stats.rulesetsCount} rulesets, ${result.stats.totalStaticRules} static rules, ${result.stats.localeKeys} i18n keys).`
  );
}
