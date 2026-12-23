(() => {
  const STORAGE_KEY = "cleanpage_settings_v1";
  const CUSTOM_STYLE_ID = "cleanpage-custom-selectors-style";

  // @generated-cosmetic-selectors:start
  const BASE_COSMETIC_SELECTORS = [
    "ins.adsbygoogle",
    ".adsbygoogle",
    ".adsbygoogle-noablate",
    "[id^=\"google_ads_iframe\"]",
    "[id^=\"div-gpt-ad\"]",
    "[id^=\"gpt_unit_\"]",
    "[id^=\"yandex_rtb_\"]",
    "[id^=\"yandex_ad_\"]",
    "[id^=\"adfox_\"]",
    ".yandex-rtb",
    ".ya-rtb",
    ".adfox-banner",
    "[data-ad-slot]",
    "[data-ad-client]",
    "[data-ad-unit]",
    "[data-ad-region]",
    "[data-ad-format]",
    "[data-google-query-id]",
    "[data-dfp-ad]",
    "[data-freestar-ad]",
    "[data-ezoic-ad]",
    ".ad-banner",
    ".ad-container",
    ".ad-wrapper",
    ".ad-slot",
    ".ad-placeholder",
    ".ad-leaderboard",
    ".ad-skyscraper",
    ".ad-sidebar",
    ".ad-sticky-footer",
    ".adsbox",
    ".advert-banner",
    ".advertisement-box",
    ".advertisement-container",
    ".sponsored-ad",
    ".sponsored-content-ad",
    ".taboola-container",
    "#taboola-below-article-thumbnails",
    "[id^=\"taboola-\"]",
    ".OUTBRAIN",
    ".ob-widget",
    ".mgbox",
    "[id^=\"M\"][id*=\"ScriptRoot\"]",
    ".teads-inread",
    ".revcontent-widget",
    "#rcjsload_container",
    ".ezoic-ad",
    ".ezoic-adpicker-ad",
    ".mv-ad-box",
    ".adthrive-ad",
    ".carbon-wrap",
    "#carbonads",
    ".bsa-cpc",
    ".smi2-widget",
    ".directadvert-block",
    "iframe[src*=\"doubleclick.net\"]",
    "iframe[src*=\"googlesyndication.com\"]",
    "iframe[src*=\"adnxs.com\"]",
    "iframe[src*=\"criteo.com\"]",
    "iframe[src*=\"criteo.net\"]",
    "iframe[src*=\"an.yandex.ru\"]",
    "iframe[src*=\"yabs.yandex.ru\"]",
    "iframe[src*=\"adfox.ru\"]",
    "iframe[src*=\"adriver.ru\"]",
    "iframe[src*=\"taboola.com\"]",
    "iframe[src*=\"outbrain.com\"]",
    "iframe[src*=\"mgid.com\"]",
    "iframe[src*=\"amazon-adsystem.com\"]",
    "iframe[src*=\"pubmatic.com\"]",
    "iframe[src*=\"rubiconproject.com\"]",
    "iframe[src*=\"openx.net\"]",
    "iframe[src*=\"smartadserver.com\"]",
    "iframe[src*=\"teads.tv\"]",
  ];

  const ANNOYANCE_SELECTORS = [
    "#onetrust-consent-sdk",
    "#onetrust-banner-sdk",
    ".onetrust-pc-dark-filter",
    "#CybotCookiebotDialog",
    "#CybotCookiebotDialogBodyUnderlay",
    ".qc-cmp2-container",
    "#qc-cmp2-container",
    "#truste-consent-track",
    ".truste_overlay",
    ".truste_box_overlay",
    ".cc-window.cc-banner",
    "#cookie-law-info-bar",
    ".cookie-consent-banner",
    ".cookie-notice-container",
    "#cookie-notice",
    "#didomi-host",
    "#didomi-popup",
    ".didomi-popup-backdrop",
    ".osano-cm-window",
    ".osano-cm-dialog",
    "#usercentrics-root",
    ".cky-consent-container",
    ".cky-overlay",
    ".cmplz-cookiebanner-container",
    "[id^=\"sp_message_container_\"]",
    ".sp-message-open-backdrop",
    "#iubenda-cs-banner",
    ".iubenda-cs-overlay",
    "#axeptio_overlay",
    "#tarteaucitronRoot",
    "#cmpbox",
    "#cmpbox2",
    "#klaro",
    ".fc-consent-root",
    "#BorlabsCookieBox",
    ".termly-styles-root",
    "#onesignal-slidedown-container",
    "#onesignal-bell-container",
    ".gravitec-bell-widget",
    ".sp-push-custom-prompt",
  ];
  // @generated-cosmetic-selectors:end

  let activeState = {
    cosmeticActive: false,
    annoyancesActive: false,
    customSelectors: [],
  };

  function normalizeHost(host) {
    if (typeof host !== "string") return "";
    let h = host.trim().toLowerCase().replace(/^\.+|\.+$/g, "");
    if (h.startsWith("www.")) h = h.slice(4);
    return h;
  }

  function isHostAllowed(host, allowlist) {
    if (!host || !Array.isArray(allowlist)) return false;
    return allowlist.some((entry) => {
      const norm = normalizeHost(entry);
      return norm && (host === norm || host.endsWith(`.${norm}`));
    });
  }

  function removeCustomStyle() {
    const existing = document.getElementById(CUSTOM_STYLE_ID);
    if (existing) {
      existing.remove();
    }
  }

  function applyCustomStyle(selectors) {
    removeCustomStyle();
    if (!Array.isArray(selectors) || selectors.length === 0) {
      return;
    }

    const validRules = [];
    for (const sel of selectors) {
      if (typeof sel !== "string") continue;
      const trimmed = sel.trim();
      if (!trimmed || /[{};@]|\/\*|\*\//.test(trimmed)) continue;
      validRules.push(
        `html[data-cleanpage-cosmetic="on"] ${trimmed} { display: none !important; visibility: hidden !important; }`
      );
    }

    if (validRules.length === 0) {
      return;
    }

    const style = document.createElement("style");
    style.id = CUSTOM_STYLE_ID;
    style.textContent = validRules.join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function applySettings(rawSettings) {
    const settings =
      rawSettings && typeof rawSettings === "object"
        ? rawSettings
        : {
            enabled: true,
            cosmeticFiltering: true,
            categories: { annoyances: true },
            allowlist: [],
            customSelectors: [],
          };

    const currentHost = normalizeHost(window.location.hostname);
    const siteAllowed = isHostAllowed(currentHost, settings.allowlist);
    const cosmeticActive = Boolean(
      settings.enabled !== false &&
        settings.cosmeticFiltering !== false &&
        !siteAllowed
    );
    const annoyancesActive = Boolean(
      cosmeticActive && settings.categories?.annoyances !== false
    );

    activeState = {
      cosmeticActive,
      annoyancesActive,
      customSelectors: Array.isArray(settings.customSelectors)
        ? settings.customSelectors
        : [],
    };

    const root = document.documentElement;
    if (!root) return;

    if (cosmeticActive) {
      root.setAttribute("data-cleanpage-cosmetic", "on");
      applyCustomStyle(activeState.customSelectors);
    } else {
      root.removeAttribute("data-cleanpage-cosmetic");
      removeCustomStyle();
    }

    if (annoyancesActive) {
      root.setAttribute("data-cleanpage-annoyances", "on");
    } else {
      root.removeAttribute("data-cleanpage-annoyances");
    }
  }

  function countHiddenElements() {
    if (!activeState.cosmeticActive) {
      return 0;
    }

    const selectors = [...BASE_COSMETIC_SELECTORS];
    if (activeState.annoyancesActive) {
      selectors.push(...ANNOYANCE_SELECTORS);
    }
    if (activeState.customSelectors.length > 0) {
      selectors.push(...activeState.customSelectors);
    }

    const matchedNodes = new Set();
    for (const sel of selectors) {
      try {
        const nodes = document.querySelectorAll(sel);
        for (const node of nodes) {
          matchedNodes.add(node);
        }
      } catch {
        // Ignore invalid user selector
      }
    }
    return matchedNodes.size;
  }

  // Initial load as early as possible at document_start
  chrome.storage.sync.get(STORAGE_KEY, (result) => {
    if (chrome.runtime.lastError) {
      return;
    }
    applySettings(result[STORAGE_KEY]);
  });

  // React instantly to settings changes from popup or options page
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && changes[STORAGE_KEY]) {
      applySettings(changes[STORAGE_KEY].newValue);
    }
  });

  // Only top frame reports cosmetic count to popup
  if (window === window.top) {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type === "GET_COSMETIC_COUNT") {
        sendResponse({ count: countHiddenElements() });
        return false;
      }
      return false;
    });
  }
})();
