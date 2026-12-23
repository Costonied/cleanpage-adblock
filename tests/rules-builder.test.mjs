import assert from "node:assert/strict";
import test from "node:test";
import {
  DYNAMIC_RULE_ID_RANGES,
  DYNAMIC_RULE_PRIORITIES,
} from "../extension/src/shared/constants.js";
import {
  buildDynamicRules,
  buildRulesetDiff,
} from "../extension/src/shared/rules-builder.js";
import { normalizeSettings } from "../extension/src/shared/storage.js";

test("buildRulesetDiff disables all rulesets when globally paused", () => {
  const settings = normalizeSettings({
    enabled: false,
    categories: { ads: true, trackers: true, social: true, annoyances: true },
  });
  const diff = buildRulesetDiff(settings);
  assert.deepEqual(diff.enableRulesetIds, []);
  assert.deepEqual(diff.disableRulesetIds, [
    "ads",
    "trackers",
    "social",
    "annoyances",
  ]);
});

test("buildRulesetDiff reflects active categories when enabled", () => {
  const settings = normalizeSettings({
    enabled: true,
    categories: { ads: true, trackers: false, social: true, annoyances: false },
  });
  const diff = buildRulesetDiff(settings);
  assert.deepEqual(diff.enableRulesetIds, ["ads", "social"]);
  assert.deepEqual(diff.disableRulesetIds, ["trackers", "annoyances"]);
});

test("buildDynamicRules creates allowlist + custom block rules with proper priorities", () => {
  const settings = normalizeSettings({
    enabled: true,
    allowlist: ["trusted.com"],
    customBlockedDomains: ["ads.noisy.net"],
  });

  const rules = buildDynamicRules(settings);
  assert.equal(rules.length, 3);

  const allowFrame = rules[0];
  assert.equal(allowFrame.id, DYNAMIC_RULE_ID_RANGES.ALLOWLIST_START);
  assert.equal(allowFrame.priority, DYNAMIC_RULE_PRIORITIES.ALLOWLIST);
  assert.equal(allowFrame.action.type, "allowAllRequests");
  assert.equal(allowFrame.condition.urlFilter, "||trusted.com^");

  const allowSub = rules[1];
  assert.equal(allowSub.id, DYNAMIC_RULE_ID_RANGES.ALLOWLIST_START + 1);
  assert.equal(allowSub.action.type, "allow");
  assert.deepEqual(allowSub.condition.initiatorDomains, ["trusted.com"]);

  const customBlock = rules[2];
  assert.equal(customBlock.id, DYNAMIC_RULE_ID_RANGES.CUSTOM_BLOCK_START);
  assert.equal(customBlock.priority, DYNAMIC_RULE_PRIORITIES.CUSTOM_BLOCK);
  assert.equal(customBlock.action.type, "block");
  assert.equal(customBlock.condition.urlFilter, "||ads.noisy.net^");
});

test("buildDynamicRules returns empty list when globally paused", () => {
  const settings = normalizeSettings({
    enabled: false,
    allowlist: ["trusted.com"],
    customBlockedDomains: ["ads.noisy.net"],
  });
  assert.deepEqual(buildDynamicRules(settings), []);
});
