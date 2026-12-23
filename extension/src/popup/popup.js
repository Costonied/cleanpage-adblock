import { extractHttpDomain, isDomainInList } from "../shared/domain.js";
import { applyI18n, t } from "../shared/i18n.js";
import { loadSettings, updateSettings } from "../shared/storage.js";

const elements = {
  powerBtn: document.getElementById("powerBtn"),
  statusText: document.getElementById("statusText"),
  networkCount: document.getElementById("networkCount"),
  cosmeticCount: document.getElementById("cosmeticCount"),
  siteDomain: document.getElementById("siteDomain"),
  siteToggleBtn: document.getElementById("siteToggleBtn"),
  reloadBanner: document.getElementById("reloadBanner"),
  reloadBtn: document.getElementById("reloadBtn"),
  openOptionsBtn: document.getElementById("openOptionsBtn"),
  categorySwitches: Array.from(
    document.querySelectorAll("input[data-category]")
  ),
};

let currentTab = null;
let currentDomain = null;
let currentSettings = null;

async function init() {
  applyI18n();

  const [tabs, settings] = await Promise.all([
    chrome.tabs.query({ active: true, currentWindow: true }),
    loadSettings(),
  ]);

  currentTab = tabs[0] || null;
  currentDomain = currentTab?.url ? extractHttpDomain(currentTab.url) : null;
  currentSettings = settings;

  render();
  await refreshStats();
  bindEvents();
}

function render() {
  const isEnabled = Boolean(currentSettings.enabled);
  const isSiteAllowed = Boolean(
    currentDomain && isDomainInList(currentDomain, currentSettings.allowlist)
  );
  const isEffectivePaused = !isEnabled || isSiteAllowed;

  document.body.classList.toggle("is-paused", isEffectivePaused);
  elements.powerBtn.classList.toggle("active", isEnabled);
  elements.powerBtn.setAttribute("aria-pressed", String(isEnabled));

  if (!isEnabled) {
    elements.statusText.textContent = t("statusPaused", "Protection paused");
  } else if (isSiteAllowed) {
    elements.statusText.textContent = t(
      "statusSiteAllowed",
      "Paused on this site"
    );
  } else {
    elements.statusText.textContent = t("statusProtected", "Protection active");
  }

  if (currentDomain) {
    elements.siteDomain.textContent = currentDomain;
    elements.siteToggleBtn.disabled = !isEnabled;
    elements.siteToggleBtn.classList.toggle("is-allowed", isSiteAllowed);
    elements.siteToggleBtn.textContent = isSiteAllowed
      ? t("resumeOnSite", "Resume on this site")
      : t("pauseOnSite", "Pause on this site");
  } else {
    elements.siteDomain.textContent = t(
      "unsupportedPage",
      "Browser internal page"
    );
    elements.siteToggleBtn.disabled = true;
    elements.siteToggleBtn.classList.remove("is-allowed");
    elements.siteToggleBtn.textContent = t("pauseOnSite", "Pause on this site");
  }

  for (const input of elements.categorySwitches) {
    const cat = input.dataset.category;
    input.checked = Boolean(currentSettings.categories?.[cat]);
    input.disabled = !isEnabled;
  }
}

async function refreshStats() {
  if (!currentTab?.id || !currentDomain) {
    elements.networkCount.textContent = "0";
    elements.cosmeticCount.textContent = "0";
    return;
  }

  try {
    const resp = await chrome.runtime.sendMessage({
      type: "GET_TAB_STATS",
      tabId: currentTab.id,
    });
    if (resp?.ok && resp.stats) {
      elements.networkCount.textContent = String(resp.stats.networkBlocked ?? 0);
    }
  } catch {
    elements.networkCount.textContent = "0";
  }

  try {
    const cosmeticResp = await chrome.tabs.sendMessage(currentTab.id, {
      type: "GET_COSMETIC_COUNT",
    });
    if (cosmeticResp && typeof cosmeticResp.count === "number") {
      elements.cosmeticCount.textContent = String(cosmeticResp.count);
    }
  } catch {
    elements.cosmeticCount.textContent = "0";
  }
}

function showReloadPrompt() {
  if (currentTab?.id && currentDomain) {
    elements.reloadBanner.classList.remove("hidden");
  }
}

function bindEvents() {
  elements.powerBtn.addEventListener("click", async () => {
    currentSettings = await updateSettings((prev) => ({
      ...prev,
      enabled: !prev.enabled,
    }));
    render();
    showReloadPrompt();
  });

  elements.siteToggleBtn.addEventListener("click", async () => {
    if (!currentDomain) return;
    currentSettings = await updateSettings((prev) => {
      const exists = isDomainInList(currentDomain, prev.allowlist);
      const nextAllowlist = exists
        ? prev.allowlist.filter(
            (d) => d !== currentDomain && !currentDomain.endsWith(`.${d}`)
          )
        : [...prev.allowlist, currentDomain];
      return {
        ...prev,
        allowlist: nextAllowlist,
      };
    });
    render();
    showReloadPrompt();
  });

  for (const input of elements.categorySwitches) {
    input.addEventListener("change", async () => {
      const cat = input.dataset.category;
      const checked = input.checked;
      currentSettings = await updateSettings((prev) => ({
        ...prev,
        categories: {
          ...prev.categories,
          [cat]: checked,
        },
      }));
      render();
      showReloadPrompt();
    });
  }

  elements.reloadBtn.addEventListener("click", async () => {
    if (currentTab?.id) {
      await chrome.tabs.reload(currentTab.id);
      window.close();
    }
  });

  elements.openOptionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
}

init();
