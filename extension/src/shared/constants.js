export const STORAGE_KEY = "cleanpage_settings_v1";

export const RULESET_IDS = ["ads", "trackers", "social", "annoyances"];

export const DYNAMIC_RULE_ID_RANGES = {
  ALLOWLIST_START: 100000,
  ALLOWLIST_STRIDE: 2,
  CUSTOM_BLOCK_START: 200000,
};

export const DYNAMIC_RULE_PRIORITIES = {
  CUSTOM_BLOCK: 2,
  ALLOWLIST: 100,
};

export const MAX_ALLOWLIST_DOMAINS = 500;
export const MAX_CUSTOM_BLOCKED_DOMAINS = 1000;
export const MAX_CUSTOM_SELECTORS = 200;

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  cosmeticFiltering: true,
  showBadgeCount: true,
  categories: {
    ads: true,
    trackers: true,
    social: false,
    annoyances: true,
  },
  allowlist: [],
  customBlockedDomains: [],
  customSelectors: [],
});

export const SUBRESOURCE_TYPES = Object.freeze([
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
