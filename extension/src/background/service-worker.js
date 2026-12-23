import { STORAGE_KEY } from "../shared/constants.js";
import { buildDynamicRules, buildRulesetDiff } from "../shared/rules-builder.js";
import { loadSettings, normalizeSettings } from "../shared/storage.js";

let syncChain = Promise.resolve();

/**
 * Serializes declarativeNetRequest updates to avoid concurrent rule ID races.
 */
function enqueueSync(settingsOverride = null) {
  syncChain = syncChain
    .then(() => applySettingsToBrowser(settingsOverride))
    .catch((err) => {
      console.error("[CleanPage] Failed to sync rules:", err);
    });
  return syncChain;
}

async function applySettingsToBrowser(settingsOverride = null) {
  const settings = settingsOverride
    ? normalizeSettings(settingsOverride)
    : await loadSettings();

  // 1. Update static rulesets
  const { enableRulesetIds, disableRulesetIds } = buildRulesetDiff(settings);
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds,
    disableRulesetIds,
  });

  // 2. Replace dynamic rules atomically
  const existingDynamicRules =
    await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existingDynamicRules.map((rule) => rule.id);
  const addRules = buildDynamicRules(settings);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules,
  });

  // 3. Configure toolbar badge
  await updateBadge(settings);
}

async function updateBadge(settings) {
  try {
    if (!settings.enabled) {
      await chrome.declarativeNetRequest.setExtensionActionOptions({
        displayActionCountAsBadgeText: false,
      });
      await chrome.action.setBadgeBackgroundColor({ color: "#64748b" });
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ color: "#ffffff" });
      }
      await chrome.action.setBadgeText({ text: "OFF" });
      return;
    }

    if (settings.showBadgeCount) {
      await chrome.action.setBadgeBackgroundColor({ color: "#0f766e" });
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ color: "#ffffff" });
      }
      await chrome.action.setBadgeText({ text: "" });
      await chrome.declarativeNetRequest.setExtensionActionOptions({
        displayActionCountAsBadgeText: true,
      });
    } else {
      await chrome.declarativeNetRequest.setExtensionActionOptions({
        displayActionCountAsBadgeText: false,
      });
      await chrome.action.setBadgeText({ text: "" });
    }
  } catch (err) {
    console.warn("[CleanPage] Badge update skipped:", err);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  enqueueSync();
});

chrome.runtime.onStartup.addListener(() => {
  enqueueSync();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && changes[STORAGE_KEY]) {
    enqueueSync(changes[STORAGE_KEY].newValue);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== "object") {
    return false;
  }

  if (message.type === "GET_TAB_STATS") {
    handleGetTabStats(message.tabId)
      .then((stats) => sendResponse({ ok: true, stats }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === "SYNC_NOW") {
    enqueueSync()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  return false;
});

async function handleGetTabStats(tabId) {
  let networkBlocked = 0;

  if (typeof tabId === "number" && tabId >= 0) {
    try {
      const matched = await chrome.declarativeNetRequest.getMatchedRules({
        tabId,
      });
      if (matched && Array.isArray(matched.rulesMatchedInfo)) {
        // Count only blocking matches (exclude allow/allowAllRequests dynamic rules in 100000..199999)
        networkBlocked = matched.rulesMatchedInfo.filter((item) => {
          const id = item?.rule?.ruleId;
          return !(typeof id === "number" && id >= 100000 && id < 200000);
        }).length;
      }
    } catch {
      networkBlocked = 0;
    }
  }

  const [enabledRulesets, dynamicRules] = await Promise.all([
    chrome.declarativeNetRequest.getEnabledRulesets(),
    chrome.declarativeNetRequest.getDynamicRules(),
  ]);

  return {
    networkBlocked,
    enabledRulesetsCount: enabledRulesets.length,
    dynamicRulesCount: dynamicRules.length,
  };
}
