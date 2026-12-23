import { DEFAULT_SETTINGS, STORAGE_KEY } from "../shared/constants.js";
import { normalizeDomain } from "../shared/domain.js";
import { applyI18n, t } from "../shared/i18n.js";
import {
  loadSettings,
  normalizeSettings,
  saveSettings,
  updateSettings,
} from "../shared/storage.js";

const el = {
  rulesSummary: document.getElementById("rulesSummary"),
  toggleGlobal: document.getElementById("toggleGlobal"),
  toggleCosmetic: document.getElementById("toggleCosmetic"),
  toggleBadge: document.getElementById("toggleBadge"),
  categorySwitches: Array.from(
    document.querySelectorAll("input[data-category]")
  ),
  allowlistForm: document.getElementById("allowlistForm"),
  allowlistInput: document.getElementById("allowlistInput"),
  allowlistItems: document.getElementById("allowlistItems"),
  customDomainsForm: document.getElementById("customDomainsForm"),
  customDomainsInput: document.getElementById("customDomainsInput"),
  customDomainsItems: document.getElementById("customDomainsItems"),
  customSelectorsInput: document.getElementById("customSelectorsInput"),
  saveSelectorsBtn: document.getElementById("saveSelectorsBtn"),
  exportBtn: document.getElementById("exportBtn"),
  importBtn: document.getElementById("importBtn"),
  importFile: document.getElementById("importFile"),
  resetBtn: document.getElementById("resetBtn"),
  toast: document.getElementById("toast"),
};

let settings = null;
let toastTimer = null;

function showToast(message, isError = false) {
  el.toast.textContent = message;
  el.toast.classList.toggle("error", isError);
  el.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add("hidden");
  }, 2600);
}

async function init() {
  applyI18n();
  settings = await loadSettings();
  render();
  await updateRulesSummary();
  bindEvents();

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && changes[STORAGE_KEY]) {
      settings = normalizeSettings(changes[STORAGE_KEY].newValue);
      render();
      updateRulesSummary();
    }
  });
}

async function updateRulesSummary() {
  try {
    const resp = await chrome.runtime.sendMessage({
      type: "GET_TAB_STATS",
      tabId: -1,
    });
    if (resp?.ok && resp.stats) {
      const label = t("rulesCountLabel", "Active rules");
      el.rulesSummary.textContent = `${label}: ${resp.stats.enabledRulesetsCount}/4 lists, ${resp.stats.dynamicRulesCount} custom`;
    }
  } catch {
    el.rulesSummary.textContent = "";
  }
}

function render() {
  el.toggleGlobal.checked = settings.enabled;
  el.toggleCosmetic.checked = settings.cosmeticFiltering;
  el.toggleBadge.checked = settings.showBadgeCount;

  for (const input of el.categorySwitches) {
    const cat = input.dataset.category;
    input.checked = Boolean(settings.categories?.[cat]);
  }

  renderDomainList(
    el.allowlistItems,
    settings.allowlist,
    t("emptyAllowlist", "No trusted sites added yet."),
    async (domain) => {
      settings = await updateSettings((prev) => ({
        ...prev,
        allowlist: prev.allowlist.filter((d) => d !== domain),
      }));
      render();
      showToast(t("msgSaved", "Saved"));
    }
  );

  renderDomainList(
    el.customDomainsItems,
    settings.customBlockedDomains,
    t("emptyCustomDomains", "No custom blocked domains added yet."),
    async (domain) => {
      settings = await updateSettings((prev) => ({
        ...prev,
        customBlockedDomains: prev.customBlockedDomains.filter(
          (d) => d !== domain
        ),
      }));
      render();
      showToast(t("msgSaved", "Saved"));
    }
  );

  el.customSelectorsInput.value = settings.customSelectors.join("\n");
}

function renderDomainList(container, items, emptyMessage, onRemove) {
  container.textContent = "";
  if (!items || items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = emptyMessage;
    container.appendChild(empty);
    return;
  }

  const removeText = t("removeButton", "Remove");
  for (const domain of items) {
    const li = document.createElement("li");
    li.className = "chip-item";

    const span = document.createElement("span");
    span.className = "chip-domain";
    span.textContent = domain;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-remove";
    btn.textContent = removeText;
    btn.addEventListener("click", () => onRemove(domain));

    li.append(span, btn);
    container.appendChild(li);
  }
}

function bindEvents() {
  el.toggleGlobal.addEventListener("change", async () => {
    settings = await updateSettings({ enabled: el.toggleGlobal.checked });
    showToast(t("msgSaved", "Saved"));
  });

  el.toggleCosmetic.addEventListener("change", async () => {
    settings = await updateSettings({
      cosmeticFiltering: el.toggleCosmetic.checked,
    });
    showToast(t("msgSaved", "Saved"));
  });

  el.toggleBadge.addEventListener("change", async () => {
    settings = await updateSettings({
      showBadgeCount: el.toggleBadge.checked,
    });
    showToast(t("msgSaved", "Saved"));
  });

  for (const input of el.categorySwitches) {
    input.addEventListener("change", async () => {
      const cat = input.dataset.category;
      settings = await updateSettings((prev) => ({
        ...prev,
        categories: {
          ...prev.categories,
          [cat]: input.checked,
        },
      }));
      showToast(t("msgSaved", "Saved"));
    });
  }

  el.allowlistForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const normalized = normalizeDomain(el.allowlistInput.value);
    if (!normalized) {
      showToast(
        t("msgInvalidDomain", "Enter a valid domain name, e.g. example.com"),
        true
      );
      return;
    }
    if (settings.allowlist.includes(normalized)) {
      showToast(t("msgDuplicateDomain", "This domain is already in the list"), true);
      return;
    }
    settings = await updateSettings((prev) => ({
      ...prev,
      allowlist: [...prev.allowlist, normalized],
    }));
    el.allowlistInput.value = "";
    render();
    showToast(t("msgSaved", "Saved"));
  });

  el.customDomainsForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const normalized = normalizeDomain(el.customDomainsInput.value);
    if (!normalized) {
      showToast(
        t("msgInvalidDomain", "Enter a valid domain name, e.g. example.com"),
        true
      );
      return;
    }
    if (settings.customBlockedDomains.includes(normalized)) {
      showToast(t("msgDuplicateDomain", "This domain is already in the list"), true);
      return;
    }
    settings = await updateSettings((prev) => ({
      ...prev,
      customBlockedDomains: [...prev.customBlockedDomains, normalized],
    }));
    el.customDomainsInput.value = "";
    render();
    showToast(t("msgSaved", "Saved"));
  });

  el.saveSelectorsBtn.addEventListener("click", async () => {
    const lines = el.customSelectorsInput.value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    settings = await updateSettings({ customSelectors: lines });
    render();
    showToast(t("msgSaved", "Saved"));
  });

  el.exportBtn.addEventListener("click", () => {
    const payload = {
      app: "CleanPage AdBlock",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cleanpage-adblock-settings.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  el.importBtn.addEventListener("click", () => {
    el.importFile.value = "";
    el.importFile.click();
  });

  el.importFile.addEventListener("change", async () => {
    const file = el.importFile.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawSettings = parsed?.settings ?? parsed;
      if (!rawSettings || typeof rawSettings !== "object") {
        throw new Error("Invalid format");
      }
      settings = await saveSettings(rawSettings);
      render();
      showToast(t("msgImported", "Settings imported successfully"));
    } catch {
      showToast(t("msgImportError", "Invalid settings file"), true);
    }
  });

  el.resetBtn.addEventListener("click", async () => {
    const confirmed = window.confirm(
      t(
        "msgResetConfirm",
        "Reset all CleanPage AdBlock settings and custom lists to defaults?"
      )
    );
    if (!confirmed) return;
    settings = await saveSettings(DEFAULT_SETTINGS);
    render();
    showToast(t("msgResetDone", "Settings reset to defaults"));
  });
}

init();
