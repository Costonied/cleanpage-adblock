import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

export const DEFAULT_SOURCES_DIR = path.join(ROOT, "data/filter-sources");
export const DEFAULT_RULES_DIR = path.join(ROOT, "extension/rules");
export const DEFAULT_COSMETIC_CSS_PATH = path.join(
  ROOT,
  "extension/src/content/cosmetic.css"
);
export const DEFAULT_CONTENT_JS_PATH = path.join(
  ROOT,
  "extension/src/content/content.js"
);

const DOMAIN_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export const ALLOWED_SUBRESOURCE_TYPES = new Set([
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

export const CATEGORY_ORDER = ["ads", "trackers", "social", "annoyances"];

export const CATEGORY_CONFIG = {
  ads: {
    id: "ads",
    sourceFile: "ads.txt",
    outputFile: "ads.json",
    idStart: 10001,
    idEnd: 19999,
    defaultThirdParty: false,
    forceThirdParty: false,
    defaultResourceTypes: [
      "script",
      "image",
      "sub_frame",
      "xmlhttprequest",
      "media",
      "ping",
      "other",
    ],
  },
  trackers: {
    id: "trackers",
    sourceFile: "trackers.txt",
    outputFile: "trackers.json",
    idStart: 20001,
    idEnd: 29999,
    defaultThirdParty: false,
    forceThirdParty: false,
    defaultResourceTypes: [
      "script",
      "image",
      "sub_frame",
      "xmlhttprequest",
      "websocket",
      "ping",
      "other",
    ],
  },
  social: {
    id: "social",
    sourceFile: "social.txt",
    outputFile: "social.json",
    idStart: 30001,
    idEnd: 39999,
    defaultThirdParty: true,
    forceThirdParty: true,
    defaultResourceTypes: [
      "script",
      "image",
      "sub_frame",
      "xmlhttprequest",
      "ping",
      "other",
    ],
  },
  annoyances: {
    id: "annoyances",
    sourceFile: "annoyances.txt",
    outputFile: "annoyances.json",
    idStart: 40001,
    idEnd: 49999,
    defaultThirdParty: true,
    forceThirdParty: false,
    defaultResourceTypes: [
      "script",
      "stylesheet",
      "sub_frame",
      "xmlhttprequest",
      "image",
      "ping",
      "other",
    ],
  },
};

export const DISALLOWED_BROAD_SELECTORS = [
  /\[class\*=["']?ad[-_s]?["']?\]/i,
  /\[id\*=["']?ad[-_s]?["']?\]/i,
  /\[class\*=["']?banner["']?\]/i,
  /\[id\*=["']?banner["']?\]/i,
  /\[class\*=["']?sponsor["']?\]/i,
  /\[class\*=["']?cookie["']?\]/i,
];

export const GENERATED_SELECTORS_START =
  "  // @generated-cosmetic-selectors:start";
export const GENERATED_SELECTORS_END = "  // @generated-cosmetic-selectors:end";

export function normalizeHost(rawHost) {
  if (typeof rawHost !== "string") {
    return null;
  }
  let host = rawHost.trim().toLowerCase();
  host = host.replace(/^\|\|/, "").replace(/\^$/, "");
  host = host.replace(/^https?:\/\//, "");
  host = host.replace(/^\*\./, "");
  host = host.replace(/^\.+|\.+$/g, "");
  if (host.startsWith("www.")) {
    host = host.slice(4);
  }
  if (!host || host.length > 253 || !DOMAIN_REGEX.test(host)) {
    return null;
  }
  return host;
}

export function normalizeFilterTarget(rawTarget) {
  if (typeof rawTarget !== "string") {
    return null;
  }
  let cleaned = rawTarget.trim();
  if (!cleaned) {
    return null;
  }
  cleaned = cleaned.replace(/^\|\|/, "").replace(/\^$/, "");
  cleaned = cleaned.replace(/^https?:\/\//i, "");

  const slashIdx = cleaned.indexOf("/");
  const hostPart = slashIdx === -1 ? cleaned : cleaned.slice(0, slashIdx);
  const rawPathPart = slashIdx === -1 ? "" : cleaned.slice(slashIdx);
  const pathPart = rawPathPart === "/" ? "" : rawPathPart;

  const host = normalizeHost(hostPart);
  if (!host) {
    return null;
  }

  if (pathPart) {
    if (!/^\/[\x21-\x7E]*$/.test(pathPart) || pathPart.includes("^")) {
      return null;
    }
    const urlFilter = pathPart.endsWith("/")
      ? `||${host}${pathPart}`
      : `||${host}${pathPart}^`;
    return { host, path: pathPart, urlFilter };
  }

  return { host, path: "", urlFilter: `||${host}^` };
}

export function parseProtectedDomains(text) {
  const entries = [];
  const seen = new Set();
  const lines = String(text || "").split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const noComment = rawLine.split("#", 1)[0].trim();
    if (!noComment) {
      return;
    }

    const wildcard = noComment.startsWith("*.");
    const host = normalizeHost(noComment);
    if (!host) {
      throw new Error(
        `Invalid protected domain on line ${index + 1}: "${rawLine.trim()}"`
      );
    }

    const key = `${wildcard ? "*." : ""}${host}`;
    if (!seen.has(key)) {
      seen.add(key);
      entries.push({ host, wildcard, raw: key });
    }
  });

  return entries;
}

export function extractTargetFromUrlFilter(urlFilter) {
  if (typeof urlFilter !== "string" || !urlFilter.startsWith("||")) {
    return null;
  }
  return normalizeFilterTarget(urlFilter);
}

/**
 * Checks whether a blocking rule conflicts with protected-domains.txt.
 *
 * Rules:
 * - Wildcard protected entries (`*.example.com`) forbid ANY rule on `example.com`
 *   or any of its subdomains (even path or thirdParty rules), as well as any
 *   whole-domain rule on a parent domain that would cover `example.com`.
 * - Exact protected entries (`example.com`) forbid:
 *   - Whole-domain rules on `example.com` (`||example.com^`)
 *   - Whole-domain rules on any parent domain that would match `example.com`
 *     (e.g. `||googleapis.com^` when `fonts.googleapis.com` is protected)
 *   - First-party path rules on `example.com` (path rules without `thirdParty`)
 *   Subdomain rules (`an.yandex.ru`) and thirdParty path rules (`vk.com/rtrg`)
 *   remain permitted unless that subdomain is itself protected.
 */
export function findProtectedConflict(entry, protectedEntries) {
  const { host, path: rulePath, domainType } = entry;
  const isWholeDomain = !rulePath;

  for (const prot of protectedEntries) {
    if (prot.wildcard) {
      if (host === prot.host || host.endsWith(`.${prot.host}`)) {
        return prot.raw;
      }
      if (isWholeDomain && prot.host.endsWith(`.${host}`)) {
        return prot.raw;
      }
      continue;
    }

    if (host === prot.host) {
      if (isWholeDomain || domainType !== "thirdParty") {
        return prot.raw;
      }
    }

    if (isWholeDomain && prot.host.endsWith(`.${host}`)) {
      return prot.raw;
    }
  }

  return null;
}

export function parseSourceFile(text, categoryConfig, sourceName = categoryConfig.sourceFile) {
  const entries = [];
  const lines = String(text || "").split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const noComment = rawLine.split("#", 1)[0].trim();
    if (!noComment) {
      return;
    }

    const tokens = noComment.split(/\s+/);
    const target = normalizeFilterTarget(tokens[0]);
    if (!target) {
      throw new Error(
        `Invalid filter target in ${sourceName}:${index + 1}: "${tokens[0]}"`
      );
    }

    let thirdParty = categoryConfig.defaultThirdParty;
    let resourceTypes = [...categoryConfig.defaultResourceTypes];

    for (const flag of tokens.slice(1)) {
      if (flag === "thirdParty") {
        thirdParty = true;
      } else if (flag === "anyParty") {
        if (categoryConfig.forceThirdParty) {
          throw new Error(
            `Category "${categoryConfig.id}" requires thirdParty (${sourceName}:${index + 1})`
          );
        }
        thirdParty = false;
      } else if (flag.startsWith("types=")) {
        const parsedTypes = flag
          .slice("types=".length)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        if (parsedTypes.length === 0) {
          throw new Error(
            `Empty resourceTypes list in ${sourceName}:${index + 1}`
          );
        }
        for (const rt of parsedTypes) {
          if (rt === "main_frame") {
            throw new Error(
              `Blocking main_frame is forbidden (${sourceName}:${index + 1})`
            );
          }
          if (!ALLOWED_SUBRESOURCE_TYPES.has(rt)) {
            throw new Error(
              `Unknown resourceType "${rt}" in ${sourceName}:${index + 1}`
            );
          }
        }
        resourceTypes = Array.from(new Set(parsedTypes));
      } else {
        throw new Error(
          `Unknown flag "${flag}" in ${sourceName}:${index + 1}`
        );
      }
    }

    if (categoryConfig.forceThirdParty) {
      thirdParty = true;
    }

    entries.push({
      host: target.host,
      path: target.path,
      urlFilter: target.urlFilter,
      domainType: thirdParty ? "thirdParty" : undefined,
      resourceTypes,
      line: index + 1,
      sourceName,
    });
  });

  return entries;
}

export function compileFilterLists({ sources, protectedText = "" }) {
  const protectedEntries = parseProtectedDomains(protectedText);
  const globalSeenUrlFilters = new Set();
  const compiled = {};
  const conflicts = [];
  const duplicates = [];

  for (const catId of CATEGORY_ORDER) {
    const config = CATEGORY_CONFIG[catId];
    const rawText = sources[catId] ?? "";
    const parsedEntries = parseSourceFile(rawText, config);

    const uniqueCategoryEntries = [];
    const seenInCategory = new Set();

    for (const entry of parsedEntries) {
      if (seenInCategory.has(entry.urlFilter)) {
        duplicates.push({
          category: catId,
          urlFilter: entry.urlFilter,
          scope: "within-category",
        });
        continue;
      }

      if (globalSeenUrlFilters.has(entry.urlFilter)) {
        duplicates.push({
          category: catId,
          urlFilter: entry.urlFilter,
          scope: "cross-category",
        });
        continue;
      }

      const protectedHit = findProtectedConflict(entry, protectedEntries);
      if (protectedHit) {
        conflicts.push({
          category: catId,
          urlFilter: entry.urlFilter,
          protectedDomain: protectedHit,
          line: entry.line,
        });
        continue;
      }

      seenInCategory.add(entry.urlFilter);
      globalSeenUrlFilters.add(entry.urlFilter);
      uniqueCategoryEntries.push(entry);
    }

    // Deterministic ordering independent of input line order
    uniqueCategoryEntries.sort((a, b) => {
      if (a.host !== b.host) return a.host.localeCompare(b.host);
      if (a.path !== b.path) return a.path.localeCompare(b.path);
      return a.urlFilter.localeCompare(b.urlFilter);
    });

    const maxRules = config.idEnd - config.idStart + 1;
    if (uniqueCategoryEntries.length > maxRules) {
      throw new Error(
        `Category "${catId}" exceeds ID range capacity (${uniqueCategoryEntries.length} > ${maxRules})`
      );
    }

    compiled[catId] = uniqueCategoryEntries.map((entry, idx) => {
      const condition = { urlFilter: entry.urlFilter };
      if (entry.domainType) {
        condition.domainType = entry.domainType;
      }
      condition.resourceTypes = entry.resourceTypes;

      return {
        id: config.idStart + idx,
        priority: 1,
        action: { type: "block" },
        condition,
      };
    });
  }

  if (conflicts.length > 0) {
    const details = conflicts
      .map(
        (c) =>
          `  - [${c.category}] ${c.urlFilter} conflicts with protected entry "${c.protectedDomain}" (line ${c.line})`
      )
      .join("\n");
    throw new Error(`Protected domain conflicts detected:\n${details}`);
  }

  return {
    rulesByCategory: compiled,
    duplicates,
    protectedCount: protectedEntries.length,
  };
}

export function formatRulesJson(rules) {
  const lines = rules.map((rule) => `  ${JSON.stringify(rule)}`);
  return `[\n${lines.join(",\n")}\n]\n`;
}

export function validateCosmeticSelectorsConfig(config) {
  if (!config || typeof config !== "object") {
    throw new Error("Cosmetic selectors config must be a JSON object");
  }

  const normalizeList = (list, name) => {
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error(`Cosmetic selectors "${name}" must be a non-empty array`);
    }
    const unique = [];
    const seen = new Set();
    for (const raw of list) {
      if (typeof raw !== "string") {
        throw new Error(`Non-string selector in "${name}"`);
      }
      const sel = raw.trim();
      if (!sel || /[{};@]|\/\*|\*\//.test(sel)) {
        throw new Error(`Unsafe CSS selector in "${name}": "${raw}"`);
      }
      for (const forbidden of DISALLOWED_BROAD_SELECTORS) {
        if (forbidden.test(sel)) {
          throw new Error(
            `Overly broad selector disallowed in "${name}": "${sel}"`
          );
        }
      }
      if (!seen.has(sel)) {
        seen.add(sel);
        unique.push(sel);
      }
    }
    return unique;
  };

  const ads = normalizeList(config.ads, "ads");
  const annoyances = normalizeList(config.annoyances, "annoyances");
  const scrollUnlockSelectors = Array.isArray(config.scrollUnlockSelectors)
    ? normalizeList(config.scrollUnlockSelectors, "scrollUnlockSelectors")
    : [];

  const siteSpecific = {};
  if (config.siteSpecific !== undefined) {
    if (
      !config.siteSpecific ||
      typeof config.siteSpecific !== "object" ||
      Array.isArray(config.siteSpecific)
    ) {
      throw new Error('Cosmetic selectors "siteSpecific" must be an object');
    }

    const rawDomains = Object.keys(config.siteSpecific).sort((a, b) =>
      a.localeCompare(b)
    );
    for (const rawDomain of rawDomains) {
      const host = normalizeHost(rawDomain);
      if (!host) {
        throw new Error(
          `Invalid domain key in cosmetic selectors "siteSpecific": "${rawDomain}"`
        );
      }
      const list = normalizeList(
        config.siteSpecific[rawDomain],
        `siteSpecific.${host}`
      );
      if (siteSpecific[host]) {
        const merged = Array.from(new Set([...siteSpecific[host], ...list]));
        siteSpecific[host] = merged;
      } else {
        siteSpecific[host] = list;
      }
    }
  }

  const siteProcedural = {};
  if (config.siteProcedural !== undefined) {
    if (
      !config.siteProcedural ||
      typeof config.siteProcedural !== "object" ||
      Array.isArray(config.siteProcedural)
    ) {
      throw new Error('Cosmetic selectors "siteProcedural" must be an object');
    }

    const validateSafeSelector = (raw, label) => {
      if (typeof raw !== "string") {
        throw new Error(`Non-string selector in "${label}"`);
      }
      const sel = raw.trim();
      if (!sel || /[{};@]|\/\*|\*\//.test(sel)) {
        throw new Error(`Unsafe CSS selector in "${label}": "${raw}"`);
      }
      for (const forbidden of DISALLOWED_BROAD_SELECTORS) {
        if (forbidden.test(sel)) {
          throw new Error(
            `Overly broad selector disallowed in "${label}": "${sel}"`
          );
        }
      }
      return sel;
    };

    const rawDomains = Object.keys(config.siteProcedural).sort((a, b) =>
      a.localeCompare(b)
    );
    for (const rawDomain of rawDomains) {
      const host = normalizeHost(rawDomain);
      if (!host) {
        throw new Error(
          `Invalid domain key in cosmetic selectors "siteProcedural": "${rawDomain}"`
        );
      }
      const rules = config.siteProcedural[rawDomain];
      if (!Array.isArray(rules) || rules.length === 0) {
        throw new Error(
          `Cosmetic selectors "siteProcedural.${host}" must be a non-empty array`
        );
      }
      const normalizedRules = rules.map((rule, idx) => {
        if (!rule || typeof rule !== "object" || Array.isArray(rule)) {
          throw new Error(
            `Invalid procedural rule at siteProcedural.${host}[${idx}]`
          );
        }
        const containerSelector = validateSafeSelector(
          rule.containerSelector,
          `siteProcedural.${host}[${idx}].containerSelector`
        );
        const excludeSelector =
          rule.excludeSelector !== undefined && rule.excludeSelector !== ""
            ? validateSafeSelector(
                rule.excludeSelector,
                `siteProcedural.${host}[${idx}].excludeSelector`
              )
            : "";
        const maxLinks =
          Number.isInteger(rule.maxLinks) && rule.maxLinks >= 0
            ? rule.maxLinks
            : 6;
        return { containerSelector, excludeSelector, maxLinks };
      });
      siteProcedural[host] = normalizedRules;
    }
  }

  return { ads, annoyances, scrollUnlockSelectors, siteSpecific, siteProcedural };
}

export function renderCosmeticCss(cosmeticConfig) {
  const { ads, annoyances, scrollUnlockSelectors } =
    validateCosmeticSelectorsConfig(cosmeticConfig);

  const adsBlock = ads
    .map((sel) => `html[data-cleanpage-cosmetic="on"] ${sel}`)
    .join(",\n");

  const annoyancesBlock = annoyances
    .map((sel) => `html[data-cleanpage-annoyances="on"] ${sel}`)
    .join(",\n");

  const sections = [
    `/* CleanPage AdBlock - Cosmetic Filtering Stylesheet\n   Generated by scripts/build-rules.mjs from data/filter-sources/cosmetic-selectors.json.\n   Rules only activate when content.js sets data-cleanpage-cosmetic="on" on <html>. */`,
    `${adsBlock} {\n  display: none !important;\n  visibility: hidden !important;\n  height: 0 !important;\n  min-height: 0 !important;\n  max-height: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  border: 0 !important;\n  overflow: hidden !important;\n}`,
    `/* Dynamically collapsed empty ad wrappers & blocked ad placeholders */\nhtml[data-cleanpage-cosmetic="on"] [data-cleanpage-collapsed="1"] {\n  display: none !important;\n  visibility: hidden !important;\n  height: 0 !important;\n  min-height: 0 !important;\n  max-height: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  border: 0 !important;\n  overflow: hidden !important;\n}`,
    `/* Cookie banners & annoyances (only when annoyances category + cosmetic filtering are active) */\n${annoyancesBlock} {\n  display: none !important;\n  visibility: hidden !important;\n  pointer-events: none !important;\n}`,
  ];

  if (scrollUnlockSelectors.length > 0) {
    const unlockBlock = scrollUnlockSelectors
      .map((sel) =>
        sel.startsWith("html.")
          ? `html[data-cleanpage-annoyances="on"]${sel.slice(4)}`
          : `html[data-cleanpage-annoyances="on"] ${sel}`
      )
      .join(",\n");
    sections.push(
      `/* Restore scrolling when a known CMP modal lock class remains on html/body */\n${unlockBlock} {\n  overflow: auto !important;\n  overflow-y: auto !important;\n}`
    );
  }

  return `${sections.join("\n\n")}\n`;
}

export function renderContentJsSelectorsBlock(cosmeticConfig) {
  const { ads, annoyances, siteSpecific, siteProcedural } =
    validateCosmeticSelectorsConfig(cosmeticConfig);

  const formatArray = (name, items) => {
    const body = items.map((sel) => `    ${JSON.stringify(sel)},`).join("\n");
    return `  const ${name} = [\n${body}\n  ];`;
  };

  const formatSiteMap = (name, map) => {
    const domains = Object.keys(map).sort((a, b) => a.localeCompare(b));
    if (domains.length === 0) {
      return `  const ${name} = {};`;
    }
    const entries = domains.map((domain) => {
      const items = map[domain]
        .map((sel) => `      ${JSON.stringify(sel)},`)
        .join("\n");
      return `    ${JSON.stringify(domain)}: [\n${items}\n    ],`;
    });
    return `  const ${name} = {\n${entries.join("\n")}\n  };`;
  };

  const formatProceduralMap = (name, map) => {
    const domains = Object.keys(map).sort((a, b) => a.localeCompare(b));
    if (domains.length === 0) {
      return `  const ${name} = {};`;
    }
    const entries = domains.map((domain) => {
      const items = map[domain]
        .map((rule) => `      ${JSON.stringify(rule)},`)
        .join("\n");
      return `    ${JSON.stringify(domain)}: [\n${items}\n    ],`;
    });
    return `  const ${name} = {\n${entries.join("\n")}\n  };`;
  };

  return [
    GENERATED_SELECTORS_START,
    formatArray("BASE_COSMETIC_SELECTORS", ads),
    "",
    formatArray("ANNOYANCE_SELECTORS", annoyances),
    "",
    formatSiteMap("SITE_COSMETIC_SELECTORS", siteSpecific),
    "",
    formatProceduralMap("SITE_PROCEDURAL_RULES", siteProcedural),
    GENERATED_SELECTORS_END,
  ].join("\n");
}

export function syncContentJsWithSelectors(contentJsSource, cosmeticConfig) {
  const startIdx = contentJsSource.indexOf(GENERATED_SELECTORS_START);
  const endIdx = contentJsSource.indexOf(GENERATED_SELECTORS_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(
      `Missing generated selector markers (${GENERATED_SELECTORS_START} ... ${GENERATED_SELECTORS_END}) in content.js`
    );
  }

  const replacement = renderContentJsSelectorsBlock(cosmeticConfig);
  return (
    contentJsSource.slice(0, startIdx) +
    replacement +
    contentJsSource.slice(endIdx + GENERATED_SELECTORS_END.length)
  );
}

export function buildAllRules({
  sourcesDir = DEFAULT_SOURCES_DIR,
  rulesDir = DEFAULT_RULES_DIR,
  cosmeticCssPath = DEFAULT_COSMETIC_CSS_PATH,
  contentJsPath = DEFAULT_CONTENT_JS_PATH,
} = {}) {
  const protectedPath = path.join(sourcesDir, "protected-domains.txt");
  const protectedText = fs.existsSync(protectedPath)
    ? fs.readFileSync(protectedPath, "utf8")
    : "";

  const sources = {};
  for (const catId of CATEGORY_ORDER) {
    const filePath = path.join(sourcesDir, CATEGORY_CONFIG[catId].sourceFile);
    sources[catId] = fs.readFileSync(filePath, "utf8");
  }

  const { rulesByCategory, duplicates, protectedCount } = compileFilterLists({
    sources,
    protectedText,
  });

  fs.mkdirSync(rulesDir, { recursive: true });
  const counts = {};
  let totalRules = 0;

  for (const catId of CATEGORY_ORDER) {
    const rules = rulesByCategory[catId];
    counts[catId] = rules.length;
    totalRules += rules.length;
    const outPath = path.join(rulesDir, CATEGORY_CONFIG[catId].outputFile);
    fs.writeFileSync(outPath, formatRulesJson(rules), "utf8");
  }

  const cosmeticJsonPath = path.join(sourcesDir, "cosmetic-selectors.json");
  let cosmeticStats = null;
  if (fs.existsSync(cosmeticJsonPath)) {
    const cosmeticConfig = JSON.parse(
      fs.readFileSync(cosmeticJsonPath, "utf8")
    );
    const validatedCosmetic = validateCosmeticSelectorsConfig(cosmeticConfig);
    fs.writeFileSync(
      cosmeticCssPath,
      renderCosmeticCss(validatedCosmetic),
      "utf8"
    );

    const existingContentJs = fs.readFileSync(contentJsPath, "utf8");
    const updatedContentJs = syncContentJsWithSelectors(
      existingContentJs,
      validatedCosmetic
    );
    fs.writeFileSync(contentJsPath, updatedContentJs, "utf8");

    const siteSpecificDomains = Object.keys(validatedCosmetic.siteSpecific);
    const siteSpecificSelectors = siteSpecificDomains.reduce(
      (sum, domain) => sum + validatedCosmetic.siteSpecific[domain].length,
      0
    );

    cosmeticStats = {
      ads: validatedCosmetic.ads.length,
      annoyances: validatedCosmetic.annoyances.length,
      scrollUnlockSelectors: validatedCosmetic.scrollUnlockSelectors.length,
      siteSpecificDomains: siteSpecificDomains.length,
      siteSpecificSelectors,
    };
  }

  return {
    counts,
    totalRules,
    duplicatesRemoved: duplicates.length,
    protectedCount,
    cosmeticStats,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = buildAllRules();
  const breakdown = CATEGORY_ORDER.map(
    (cat) => `${cat}=${result.counts[cat]}`
  ).join(", ");
  console.log(
    `Built ${result.totalRules} static DNR rules (${breakdown}); ${result.protectedCount} protected domains checked; ${result.duplicatesRemoved} duplicates deduplicated.`
  );
  if (result.cosmeticStats) {
    console.log(
      `Synced cosmetic selectors: ${result.cosmeticStats.ads} ad selectors, ${result.cosmeticStats.annoyances} annoyance selectors, ${result.cosmeticStats.scrollUnlockSelectors} scroll-unlock rules, ${result.cosmeticStats.siteSpecificSelectors} site-specific rules across ${result.cosmeticStats.siteSpecificDomains} domains.`
    );
  }
}
