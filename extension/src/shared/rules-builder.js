import {
  DYNAMIC_RULE_ID_RANGES,
  DYNAMIC_RULE_PRIORITIES,
  RULESET_IDS,
  SUBRESOURCE_TYPES,
} from "./constants.js";
import { sanitizeDomainList } from "./domain.js";

/**
 * Computes which static rulesets should be enabled vs disabled.
 */
export function buildRulesetDiff(settings) {
  const enableRulesetIds = [];
  const disableRulesetIds = [];

  for (const id of RULESET_IDS) {
    const shouldEnable = Boolean(settings.enabled && settings.categories?.[id]);
    if (shouldEnable) {
      enableRulesetIds.push(id);
    } else {
      disableRulesetIds.push(id);
    }
  }

  return { enableRulesetIds, disableRulesetIds };
}

/**
 * Builds Chrome declarativeNetRequest dynamic rules from settings.
 * When protection is globally disabled, returns an empty array.
 */
export function buildDynamicRules(settings) {
  if (!settings || !settings.enabled) {
    return [];
  }

  const rules = [];
  const allowlist = sanitizeDomainList(settings.allowlist);
  const customBlocked = sanitizeDomainList(settings.customBlockedDomains);

  // 1. Allowlist rules (priority 100 - overrides all static & custom block rules)
  allowlist.forEach((domain, index) => {
    const baseId =
      DYNAMIC_RULE_ID_RANGES.ALLOWLIST_START +
      index * DYNAMIC_RULE_ID_RANGES.ALLOWLIST_STRIDE;

    // Allow all requests initiated within main_frame/sub_frame of trusted site
    rules.push({
      id: baseId,
      priority: DYNAMIC_RULE_PRIORITIES.ALLOWLIST,
      action: { type: "allowAllRequests" },
      condition: {
        urlFilter: `||${domain}^`,
        resourceTypes: ["main_frame", "sub_frame"],
      },
    });

    // Also allow subresources initiated by the trusted domain immediately
    rules.push({
      id: baseId + 1,
      priority: DYNAMIC_RULE_PRIORITIES.ALLOWLIST,
      action: { type: "allow" },
      condition: {
        initiatorDomains: [domain],
        resourceTypes: [...SUBRESOURCE_TYPES],
      },
    });
  });

  // 2. Custom blocked domains (priority 2)
  customBlocked.forEach((domain, index) => {
    const ruleId = DYNAMIC_RULE_ID_RANGES.CUSTOM_BLOCK_START + index;
    rules.push({
      id: ruleId,
      priority: DYNAMIC_RULE_PRIORITIES.CUSTOM_BLOCK,
      action: { type: "block" },
      condition: {
        urlFilter: `||${domain}^`,
        resourceTypes: [...SUBRESOURCE_TYPES],
      },
    });
  });

  return rules;
}
