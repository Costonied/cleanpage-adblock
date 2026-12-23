import {
  DEFAULT_SETTINGS,
  MAX_ALLOWLIST_DOMAINS,
  MAX_CUSTOM_BLOCKED_DOMAINS,
  MAX_CUSTOM_SELECTORS,
  RULESET_IDS,
  STORAGE_KEY,
} from "./constants.js";
import { sanitizeDomainList, sanitizeSelectorList } from "./domain.js";

/**
 * Merges raw/untrusted stored object with defaults and sanitizes all fields.
 */
export function normalizeSettings(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const rawCategories =
    input.categories && typeof input.categories === "object"
      ? input.categories
      : {};

  const categories = {};
  for (const id of RULESET_IDS) {
    categories[id] =
      typeof rawCategories[id] === "boolean"
        ? rawCategories[id]
        : DEFAULT_SETTINGS.categories[id];
  }

  return {
    enabled:
      typeof input.enabled === "boolean"
        ? input.enabled
        : DEFAULT_SETTINGS.enabled,
    cosmeticFiltering:
      typeof input.cosmeticFiltering === "boolean"
        ? input.cosmeticFiltering
        : DEFAULT_SETTINGS.cosmeticFiltering,
    showBadgeCount:
      typeof input.showBadgeCount === "boolean"
        ? input.showBadgeCount
        : DEFAULT_SETTINGS.showBadgeCount,
    categories,
    allowlist: sanitizeDomainList(input.allowlist, MAX_ALLOWLIST_DOMAINS),
    customBlockedDomains: sanitizeDomainList(
      input.customBlockedDomains,
      MAX_CUSTOM_BLOCKED_DOMAINS
    ),
    customSelectors: sanitizeSelectorList(
      input.customSelectors,
      MAX_CUSTOM_SELECTORS
    ),
  };
}

export async function loadSettings() {
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  return normalizeSettings(result[STORAGE_KEY]);
}

export async function saveSettings(nextSettings) {
  const normalized = normalizeSettings(nextSettings);
  await chrome.storage.sync.set({ [STORAGE_KEY]: normalized });
  return normalized;
}

export async function updateSettings(updater) {
  const current = await loadSettings();
  const patch =
    typeof updater === "function" ? updater(current) : { ...current, ...updater };
  return saveSettings(patch);
}
