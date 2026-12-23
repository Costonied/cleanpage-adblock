(() => {
  const STORAGE_KEY = "cleanpage_settings_v1";
  const SITE_STYLE_ID = "cleanpage-site-cosmetic-style";
  const CUSTOM_STYLE_ID = "cleanpage-custom-selectors-style";
  const COLLAPSED_ATTR = "data-cleanpage-collapsed";
  const COLLAPSED_KIND_ATTR = "data-cleanpage-collapsed-kind";
  const INLINE_OVERRIDE_ATTR = "data-cleanpage-inline-override";
  const COLLAPSE_DEBOUNCE_MS = 80;
  const MAX_WRAPPER_DEPTH = 4;
  const MAX_SUBTREE_NODES = 40;
  const MAX_PROCEDURAL_SCAN_NODES = 2500;
  const MAX_PROCEDURAL_BADGE_CHILDREN = 8;

  const COLLAPSE_CSS_BODY =
    "display: none !important; visibility: hidden !important; height: 0 !important; min-height: 0 !important; max-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: hidden !important;";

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
    "[id^=\"AdFox_banner_\"]",
    "[id^=\"AdFox_iframe_\"]",
    "iframe[name^=\"adfox_transport_\"]",
    "[class^=\"yandex_rtb_\"]",
    "[class*=\" yandex_rtb_\"]",
    ".yandex-rtb",
    ".ya-rtb",
    ".adfox-banner",
    ".adfox-banner-placeholder",
    ".banner-container__placeholder",
    ".roxotAd",
    ".roxotAdContainer",
    "[data-roxot-ad-container]",
    "[data-roxot-placement-id]",
    ".trg-b-wrap",
    ".trg-b-media",
    "[id^=\"trg-b-\"]",
    "[id^=\"ssp-b-\"]",
    "[data-trg-id]",
    "[data-testid=\"card-rtb\"]",
    "[data-testid=\"card-rtb-ad\"]",
    "[data-ad-type=\"mytarget\"]",
    "article[aria-label=\"Карточка рекламы\"]",
    "[data-ad-slot]",
    "[data-ad-client]",
    "[data-ad-unit]",
    "[data-ad-region]",
    "[data-ad-format]",
    "[data-ad-status]",
    "[data-ad-name]",
    "[data-ad-position]",
    "[data-testid=\"ad-slot\"]",
    "[data-testid=\"ad-banner\"]",
    "[data-google-query-id]",
    "[data-dfp-ad]",
    "[data-freestar-ad]",
    "[data-ezoic-ad]",
    ".ad-banner",
    ".ad-container",
    ".ad-wrapper",
    ".ad-slot",
    ".ad-placeholder",
    ".ad-slot-placeholder",
    ".ads-placeholder",
    ".advert-placeholder",
    ".ad-skeleton",
    ".ad-leaderboard",
    ".ad-skyscraper",
    ".ad-sidebar",
    ".ad-sticky",
    ".ad-sticky-footer",
    ".ad-unit",
    ".ad-box",
    ".ad-block",
    ".ad-frame",
    ".gpt-ad",
    ".dfp-ad",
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
    "iframe[src*=\"yandex.ru/ads/\"]",
    "iframe[src*=\"yandex.ru/adfox/\"]",
    "iframe[src*=\"adfox.ru\"]",
    "iframe[src*=\"adriver.ru\"]",
    "iframe[src*=\"ad.mail.ru\"]",
    "iframe[src*=\"r.mradx.net\"]",
    "iframe[src*=\"skcrtxr.com\"]",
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

  const SITE_COSMETIC_SELECTORS = {
    "dzen.ru": [
      "[class^=\"csr-uniq\"]",
      "[data-testid^=\"zen-row-\"] > div:has([data-testid=\"card-rtb\"])",
      "[data-testid^=\"zen-row-\"] > div:has([class^=\"csr-uniq\"])",
    ],
    "habr.com": [
      ".header-banner-wrapper",
      ".tm-header-banner",
      ".element-wrapper.above-header",
      ".element-wrapper.half-page",
      ".element-wrapper.medium-rectangle",
      ".tm-adfox-banner",
      ".tm-adfox-banner__container",
      ".tm-dfp-banner",
      ".block:has(> .element-wrapper.half-page)",
      ".block:has(> .element-wrapper.medium-rectangle)",
      ".block:has(> .adfox-banner-placeholder)",
      ".block:has(> .element-wrapper > .adfox-banner-placeholder)",
    ],
    "mail.ru": [
      ".tgb-wrapper__trap",
      ".tgb-wrapper",
      ".tgb-wrapper__container",
      ".tgbv-wrapper__trap",
      ".tgbv-wrapper",
      ".tgbv-wrapper__container",
      ".widget__container:has(.tgbv-wrapper)",
      ".widget__container:has(.tgbv-wrapper__trap)",
      ".widget__container:has([class^=\"csr-uniq\"])",
      ".balloon_ad-info",
      ".fullscreen-ad-wrapper",
      ".mailru-visibility-check",
      "[class^=\"csr-uniq\"]",
      "[slot=\"main-column\"] > div:has([class^=\"csr-uniq\"])",
      "[data-testid^=\"zen-row-\"] > div:has([data-testid=\"card-rtb\"])",
      "[data-testid^=\"zen-row-\"] > div:has([class^=\"csr-uniq\"])",
    ],
    "reddit.com": [
      "shreddit-ad-post",
      "shreddit-comments-page-ad",
      "shreddit-feed-ad",
    ],
    "youtube.com": [
      "ytd-ad-slot-renderer",
      "ytd-banner-promo-renderer",
      "ytd-in-feed-ad-layout-renderer",
      "ytd-promoted-sparkles-web-renderer",
      "ytd-display-ad-renderer",
      "#masthead-ad",
      "#player-ads",
    ],
  };

  const SITE_PROCEDURAL_RULES = {
    "dzen.ru": [
      {"containerSelector":"[data-testid^=\"zen-row-\"] > div","excludeSelector":"input, form, nav","maxLinks":8},
    ],
    "mail.ru": [
      {"containerSelector":".grid__main-col > div","excludeSelector":"input, form, nav, .feed__row, [data-testid^=\"zen-row-\"], [slot=\"main-column\"]","maxLinks":6},
      {"containerSelector":"[slot=\"main-column\"] > div","excludeSelector":"input, form, nav, .feed__row, [data-testid^=\"zen-row-\"]","maxLinks":6},
      {"containerSelector":".widget__container","excludeSelector":"input, form, nav, table, #mailbox","maxLinks":6},
      {"containerSelector":".grid__lcol > div","excludeSelector":"input, form, nav, table, .widget__container","maxLinks":6},
      {"containerSelector":"#grid > div > div > div","excludeSelector":"input, form, nav, table, #mailbox, .widget__container, [slot=\"main-column\"], .feed__row, [data-testid^=\"zen-row-\"]","maxLinks":6},
      {"containerSelector":"[data-testid^=\"zen-row-\"] > div","excludeSelector":"input, form, nav","maxLinks":8},
      {"containerSelector":".feed__row > div","excludeSelector":"input, form, nav","maxLinks":8},
    ],
  };
  // @generated-cosmetic-selectors:end

  const NEVER_COLLAPSE_TAGS = new Set([
    "HTML",
    "BODY",
    "HEAD",
    "MAIN",
    "HEADER",
    "NAV",
    "FOOTER",
    "ASIDE",
    "ARTICLE",
    "FORM",
    "TABLE",
    "THEAD",
    "TBODY",
    "TFOOT",
    "TR",
    "TD",
    "TH",
    "UL",
    "OL",
    "DIALOG",
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
  ]);

  const NEVER_COLLAPSE_IDS = new Set([
    "app",
    "root",
    "mount",
    "__next",
    "__nuxt",
    "page",
    "main",
    "content",
    "header",
    "footer",
    "sidebar",
  ]);

  const NEVER_COLLAPSE_ROLES = new Set([
    "main",
    "navigation",
    "banner",
    "contentinfo",
    "complementary",
    "dialog",
    "alertdialog",
    "search",
  ]);

  const REAL_CONTENT_TAGS = new Set([
    "ARTICLE",
    "MAIN",
    "NAV",
    "HEADER",
    "FOOTER",
    "ASIDE",
    "FORM",
    "INPUT",
    "TEXTAREA",
    "SELECT",
    "BUTTON",
    "VIDEO",
    "AUDIO",
    "CANVAS",
    "PICTURE",
    "TABLE",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "SVG",
    "OBJECT",
    "EMBED",
  ]);

  const IGNORED_META_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "LINK",
    "META",
  ]);

  const AD_LABEL_RE =
    /^(?:ad|ads|adv|advertisement|advertising|sponsored|sponsored content|promoted|promotion|partner content|paid content|реклама|рекламный блок|промо|партн[её]рский материал|anzeige|werbung|publicit[eé]|publicidad|pubblicit[aà]|an[uú]ncio|reklama|広告|广告)$/i;

  const AD_BADGE_TEXT_RE =
    /^(?:(?:[a-z0-9а-яё][a-z0-9а-яё.-]{1,35}\.[a-zа-яё]{2,10}\s*[·•|/-]?\s*)?(?:реклама|рекламный\s+блок|промо)(?:\s*[·•|/-]?\s*(?:0|6|12|16|18)\+)?|(?:0|6|12|16|18)\+\s*[·•|/-]?\s*реклама)$/iu;

  const ZERO_WIDTH_RE = /[\u200B-\u200F\u2060\uFEFF\u00AD]/g;

  const CYRILLIC_HOMOGLYPH_MAP = {
    a: "а",
    A: "а",
    b: "в",
    B: "в",
    c: "с",
    C: "с",
    e: "е",
    E: "е",
    h: "н",
    H: "н",
    k: "к",
    K: "к",
    "\u0138": "к",
    "\u03BA": "к",
    m: "м",
    M: "м",
    o: "о",
    O: "о",
    p: "р",
    P: "р",
    "\u03C1": "р",
    t: "т",
    T: "т",
    x: "х",
    X: "х",
    y: "у",
  };

  const CYRILLIC_HOMOGLYPH_RE = /[aAbBcCeEhHkK\u0138\u03BAmMoOpP\u03C1tTxXy]/g;
  const MAYBE_OBFUSCATED_BADGE_RE = /[лп]/i;

  const PLACEHOLDER_HINT_RE =
    /(?:^|[-_\s])(?:placeholder|skeleton|shimmer|loader|loading|loads|adfox|ad-slot|ad-wrapper|ad-container|ad-banner|ad-box|ad-unit|ad-label|ads|banner-wrapper|banner-container|header-banner|above-header|half-page|medium-rectangle|roxot|visibility-check|tgb-wrapper|tgbv-wrapper|trg-b)(?:$|[-_\s])/i;

  const AD_RESOURCE_URL_RE =
    /(?:doubleclick\.net|googlesyndication\.com|googleadservices\.com|adnxs\.com|criteo\.(?:com|net)|an\.yandex\.[a-z.]+|yabs\.yandex\.[a-z.]+|yandex\.[a-z.]+\/(?:ads|adfox|an)\/|get-adfox-content|get-direct\/|adfox\.ru|adriver\.ru|ad\.mail\.ru|r\.mradx\.net|ads\.vk\.(?:com|ru)|skcrtxr\.com|taboola\.com|outbrain\.com|mgid\.com|amazon-adsystem\.com|pubmatic\.com|rubiconproject\.com|openx\.net|smartadserver\.com|teads\.tv)/i;

  let activeState = {
    cosmeticActive: false,
    annoyancesActive: false,
    currentHost: "",
    siteSelectors: [],
    siteCss: "",
    customSelectors: [],
    customCss: "",
    proceduralRules: [],
  };

  let mutationObserver = null;
  let rootAttrObserver = null;
  let collapseTimer = null;
  let sweepTimers = [];
  let lifecycleBound = false;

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

  function hostMatchesDomain(host, domain) {
    const norm = normalizeHost(domain);
    return Boolean(host && norm && (host === norm || host.endsWith(`.${norm}`)));
  }

  function getSiteSelectorsForHost(host, siteMap) {
    if (!host || !siteMap || typeof siteMap !== "object") {
      return [];
    }
    const matched = [];
    const seen = new Set();
    for (const [domain, selectors] of Object.entries(siteMap)) {
      if (!Array.isArray(selectors) || !hostMatchesDomain(host, domain)) {
        continue;
      }
      for (const sel of selectors) {
        if (typeof sel === "string" && sel && !seen.has(sel)) {
          seen.add(sel);
          matched.push(sel);
        }
      }
    }
    return matched;
  }

  function getProceduralRulesForHost(host, ruleMap) {
    if (!host || !ruleMap || typeof ruleMap !== "object") {
      return [];
    }
    const matched = [];
    for (const [domain, rules] of Object.entries(ruleMap)) {
      if (!Array.isArray(rules) || !hostMatchesDomain(host, domain)) {
        continue;
      }
      for (const rule of rules) {
        if (rule && typeof rule.containerSelector === "string") {
          matched.push(rule);
        }
      }
    }
    return matched;
  }

  /**
   * Resolves user custom selectors for the current host.
   * Supports both plain CSS selectors (`.promo`) and domain-scoped rules (`habr.com##.promo`).
   */
  function resolveCustomSelectorsForHost(rawSelectors, host) {
    if (!Array.isArray(rawSelectors) || rawSelectors.length === 0) {
      return [];
    }
    const resolved = [];
    for (const raw of rawSelectors) {
      if (typeof raw !== "string") continue;
      const trimmed = raw.trim();
      if (!trimmed || /[{};@]|\/\*|\*\//.test(trimmed)) continue;

      const hashIdx = trimmed.indexOf("##");
      if (hashIdx !== -1) {
        const domainSpec = trimmed.slice(0, hashIdx).trim();
        const selectorPart = trimmed.slice(hashIdx + 2).trim();
        if (!selectorPart) continue;
        if (!domainSpec) {
          resolved.push(selectorPart);
          continue;
        }
        const domains = domainSpec
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean);
        if (domains.some((d) => hostMatchesDomain(host, d))) {
          resolved.push(selectorPart);
        }
      } else {
        resolved.push(trimmed);
      }
    }
    return resolved;
  }

  function buildScopedCssText(selectors) {
    if (!Array.isArray(selectors) || selectors.length === 0) {
      return "";
    }
    const validRules = [];
    for (const sel of selectors) {
      if (typeof sel !== "string") continue;
      const trimmed = sel.trim();
      if (!trimmed || /[{};@]|\/\*|\*\//.test(trimmed)) continue;
      validRules.push(
        `html[data-cleanpage-cosmetic="on"] ${trimmed} { ${COLLAPSE_CSS_BODY} }`
      );
    }
    return validRules.join("\n");
  }

  function removeStyleById(styleId) {
    const existing = document.getElementById(styleId);
    if (existing) {
      existing.remove();
    }
  }

  function hasNonManagedStylesAfter(el) {
    let sibling = el.nextElementSibling;
    while (sibling) {
      if (
        (sibling.tagName === "STYLE" || sibling.tagName === "LINK") &&
        sibling.id !== SITE_STYLE_ID &&
        sibling.id !== CUSTOM_STYLE_ID
      ) {
        return true;
      }
      sibling = sibling.nextElementSibling;
    }
    return false;
  }

  /**
   * Ensures a managed <style> tag exists at the end of <head> (or <html> at document_start),
   * is enabled, and retains the exact expected CSS rules.
   */
  function ensureStyleTag(styleId, cssText) {
    if (!cssText) {
      removeStyleById(styleId);
      return;
    }

    const targetParent = document.head || document.documentElement;
    if (!targetParent) {
      return;
    }

    const existing = document.getElementById(styleId);
    if (
      existing &&
      existing.parentElement === targetParent &&
      existing.textContent === cssText &&
      !existing.disabled
    ) {
      if (hasNonManagedStylesAfter(existing)) {
        targetParent.appendChild(existing);
      }
      return;
    }

    if (existing) {
      existing.remove();
    }

    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = cssText;
    targetParent.appendChild(style);
  }

  /**
   * Restores root attributes and injected stylesheets if page hydration or anti-adblock
   * scripts remove, disable, or relocate them after document_start.
   */
  function ensureCosmeticIntegrity() {
    const root = document.documentElement;
    if (!root || !activeState.cosmeticActive) {
      return;
    }

    if (root.getAttribute("data-cleanpage-cosmetic") !== "on") {
      root.setAttribute("data-cleanpage-cosmetic", "on");
    }

    if (activeState.annoyancesActive) {
      if (root.getAttribute("data-cleanpage-annoyances") !== "on") {
        root.setAttribute("data-cleanpage-annoyances", "on");
      }
    } else if (root.getAttribute("data-cleanpage-annoyances") !== null) {
      root.removeAttribute("data-cleanpage-annoyances");
    }

    ensureStyleTag(SITE_STYLE_ID, activeState.siteCss);
    ensureStyleTag(CUSTOM_STYLE_ID, activeState.customCss);
  }

  function forceHideInlineDisplay(el) {
    if (!el || !el.style || typeof el.style.getPropertyValue !== "function") {
      return;
    }
    const inlineDisplay = (el.style.getPropertyValue("display") || "").trim();
    if (inlineDisplay && inlineDisplay.toLowerCase() !== "none") {
      el.style.setProperty("display", "none", "important");
      el.setAttribute(INLINE_OVERRIDE_ATTR, "1");
    }
  }

  function restoreInlineDisplay(el) {
    if (!el || el.getAttribute(INLINE_OVERRIDE_ATTR) !== "1") {
      return;
    }
    if (el.style && typeof el.style.removeProperty === "function") {
      el.style.removeProperty("display");
    }
    el.removeAttribute(INLINE_OVERRIDE_ATTR);
  }

  function getElementHintString(el) {
    const id = typeof el.id === "string" ? el.id : "";
    const cls =
      typeof el.className === "string"
        ? el.className
        : typeof el.getAttribute === "function"
          ? el.getAttribute("class") || ""
          : "";
    return `${id} ${cls}`.trim();
  }

  function hasPlaceholderHintInSubtree(root, limit = MAX_SUBTREE_NODES) {
    const stack = [root];
    let visited = 0;
    while (stack.length > 0 && visited < limit) {
      const node = stack.pop();
      visited += 1;
      if (PLACEHOLDER_HINT_RE.test(getElementHintString(node))) {
        return true;
      }
      const children = node.children;
      if (children) {
        for (let i = children.length - 1; i >= 0; i -= 1) {
          stack.push(children[i]);
        }
      }
    }
    return false;
  }

  function isElementHiddenOrMatched(el, matchedAdSet) {
    return (
      matchedAdSet.has(el) || el.getAttribute(COLLAPSED_ATTR) === "1"
    );
  }

  function isLoadedNonPixelImage(img) {
    const w = Number(img.naturalWidth || 0);
    const h = Number(img.naturalHeight || 0);
    if (w > 1 || h > 1) {
      return true;
    }
    if (img.complete === false) {
      return true;
    }
    return false;
  }

  /**
   * Inspects a non-ad sibling subtree inside a candidate wrapper to ensure it
   * contains NO real content (links, headings, buttons, media, non-ad text).
   */
  function inspectSiblingSubtree(root, matchedAdSet, state) {
    const stack = [root];
    while (stack.length > 0) {
      const node = stack.pop();
      if (!node) continue;

      if (node.nodeType === 3) {
        const text = (node.nodeValue || "").trim();
        if (text) {
          state.textParts.push(text);
          state.textLength += text.length;
          if (state.textLength > 40) {
            return false;
          }
        }
        continue;
      }

      if (node.nodeType !== 1) {
        continue;
      }

      const tag = node.tagName;
      if (IGNORED_META_TAGS.has(tag)) {
        continue;
      }
      if (isElementHiddenOrMatched(node, matchedAdSet)) {
        continue;
      }

      state.visitedNodes += 1;
      if (state.visitedNodes > MAX_SUBTREE_NODES) {
        return false;
      }

      if (REAL_CONTENT_TAGS.has(tag)) {
        return false;
      }
      if (tag === "IFRAME") {
        return false;
      }
      if (tag === "IMG") {
        if (isLoadedNonPixelImage(node)) {
          return false;
        }
        continue;
      }
      if (tag === "A") {
        const href = (node.getAttribute("href") || "").trim();
        const text = (node.textContent || "").trim();
        if (href || text) {
          return false;
        }
      }

      const childNodes = node.childNodes;
      if (childNodes) {
        for (let i = childNodes.length - 1; i >= 0; i -= 1) {
          stack.push(childNodes[i]);
        }
      }
    }

    return true;
  }

  function isCandidateWrapperAllowed(el) {
    if (!el || el.nodeType !== 1) return false;
    if (NEVER_COLLAPSE_TAGS.has(el.tagName)) return false;
    if (el.id && NEVER_COLLAPSE_IDS.has(el.id.toLowerCase())) return false;
    const role = el.getAttribute("role");
    if (role && NEVER_COLLAPSE_ROLES.has(role.toLowerCase())) return false;
    return true;
  }

  /**
   * Determines whether `el` is purely a wrapper around matched/collapsed ad nodes
   * (optionally alongside an empty skeleton/placeholder or short "Ad"/"Реклама" label).
   */
  function isPureAdWrapper(el, matchedAdSet) {
    if (!isCandidateWrapperAllowed(el)) {
      return false;
    }

    const state = {
      visitedNodes: 0,
      textParts: [],
      textLength: 0,
    };

    const childNodes = el.childNodes;
    if (!childNodes || childNodes.length === 0) {
      return false;
    }

    for (let i = 0; i < childNodes.length; i += 1) {
      const child = childNodes[i];

      if (child.nodeType === 3) {
        const text = (child.nodeValue || "").trim();
        if (text) {
          state.textParts.push(text);
          state.textLength += text.length;
          if (state.textLength > 40) {
            return false;
          }
        }
        continue;
      }

      if (child.nodeType !== 1) {
        continue;
      }

      if (IGNORED_META_TAGS.has(child.tagName)) {
        continue;
      }

      if (isElementHiddenOrMatched(child, matchedAdSet)) {
        continue;
      }

      const beforeTextIdx = state.textParts.length;
      if (!inspectSiblingSubtree(child, matchedAdSet, state)) {
        return false;
      }

      const siblingText = state.textParts
        .slice(beforeTextIdx)
        .join(" ")
        .trim();

      const isExplicitAdLabel =
        siblingText.length > 0 && AD_LABEL_RE.test(siblingText);
      const isKnownPlaceholder = hasPlaceholderHintInSubtree(child);
      const isAnonymousEmptySpacer =
        !child.id &&
        (!child.children || child.children.length === 0) &&
        siblingText.length === 0;

      if (!isExplicitAdLabel && !isKnownPlaceholder && !isAnonymousEmptySpacer) {
        return false;
      }
    }

    const totalText = state.textParts.join(" ").trim();
    if (totalText.length > 0 && !AD_LABEL_RE.test(totalText)) {
      return false;
    }

    return true;
  }

  function querySelectorSafeAll(selectors) {
    const found = new Set();
    if (!Array.isArray(selectors) || selectors.length === 0) {
      return found;
    }

    try {
      const combined = selectors.join(",");
      const nodes = document.querySelectorAll(combined);
      for (let i = 0; i < nodes.length; i += 1) {
        found.add(nodes[i]);
      }
      return found;
    } catch {
      // Fallback per-selector when any individual selector is unsupported/invalid
    }

    for (const sel of selectors) {
      try {
        const nodes = document.querySelectorAll(sel);
        for (let i = 0; i < nodes.length; i += 1) {
          found.add(nodes[i]);
        }
      } catch {
        // Ignore invalid selector
      }
    }
    return found;
  }

  function normalizeAdBadgeText(raw) {
    if (!raw) return "";
    const cleaned = String(raw)
      .replace(ZERO_WIDTH_RE, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return "";
    return cleaned.replace(
      CYRILLIC_HOMOGLYPH_RE,
      (ch) => CYRILLIC_HOMOGLYPH_MAP[ch] || ch
    );
  }

  function isHiddenDecoyElement(el, checkVisibility) {
    if (!el || el.nodeType !== 1) return false;
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      try {
        const cs = window.getComputedStyle(el);
        if (
          cs.display === "none" ||
          cs.opacity === "0" ||
          cs.fontSize === "0px" ||
          (checkVisibility && cs.visibility === "hidden")
        ) {
          return true;
        }
      } catch {
        // Ignore
      }
    } else if (el.style && typeof el.style.getPropertyValue === "function") {
      const display = (el.style.getPropertyValue("display") || "")
        .trim()
        .toLowerCase();
      const opacity = (el.style.getPropertyValue("opacity") || "").trim();
      const fontSize = (el.style.getPropertyValue("font-size") || "")
        .trim()
        .toLowerCase();
      const visibility = (el.style.getPropertyValue("visibility") || "")
        .trim()
        .toLowerCase();
      if (
        display === "none" ||
        opacity === "0" ||
        fontSize === "0" ||
        fontSize === "0px" ||
        (checkVisibility && visibility === "hidden")
      ) {
        return true;
      }
    }
    return false;
  }

  function getVisibleNodeText(root, checkVisibility) {
    let out = "";
    const walk = (node) => {
      const childNodes = node.childNodes;
      if (!childNodes) return;
      for (let i = 0; i < childNodes.length; i += 1) {
        const child = childNodes[i];
        if (child.nodeType === 3) {
          out += child.nodeValue || "";
        } else if (child.nodeType === 1) {
          if (IGNORED_META_TAGS.has(child.tagName)) continue;
          if (isHiddenDecoyElement(child, checkVisibility)) continue;
          walk(child);
        }
      }
    };
    walk(root);
    return out;
  }

  function hasAdBadgeInContainer(container) {
    const checkVisibility = container.getAttribute(COLLAPSED_ATTR) !== "1";
    const stack = [container];
    let visited = 0;

    while (stack.length > 0 && visited < MAX_PROCEDURAL_SCAN_NODES) {
      const node = stack.pop();
      if (!node || node.nodeType !== 1) continue;
      if (IGNORED_META_TAGS.has(node.tagName)) continue;

      visited += 1;

      const ariaLabel = (node.getAttribute("aria-label") || "").trim();
      if (ariaLabel && AD_LABEL_RE.test(ariaLabel)) {
        return true;
      }
      if (ariaLabel === "Карточка рекламы") {
        return true;
      }

      const children = node.children;
      const childCount = children ? children.length : 0;
      if (childCount <= MAX_PROCEDURAL_BADGE_CHILDREN) {
        const rawText = node.textContent || "";
        if (rawText.length > 0 && rawText.length <= 120) {
          const normalized = normalizeAdBadgeText(rawText);
          if (
            normalized.length > 0 &&
            normalized.length <= 60 &&
            AD_BADGE_TEXT_RE.test(normalized)
          ) {
            return true;
          }
          if (childCount > 0 && MAYBE_OBFUSCATED_BADGE_RE.test(normalized)) {
            const visible = normalizeAdBadgeText(
              getVisibleNodeText(node, checkVisibility)
            );
            if (
              visible.length > 0 &&
              visible.length <= 60 &&
              AD_BADGE_TEXT_RE.test(visible)
            ) {
              return true;
            }
          }
        }
      }

      if (children) {
        for (let i = children.length - 1; i >= 0; i -= 1) {
          stack.push(children[i]);
        }
      }
    }

    return false;
  }

  function matchesExcludeSelector(root, selector) {
    if (!selector) {
      return false;
    }
    try {
      if (typeof root.matches === "function" && root.matches(selector)) {
        return true;
      }
      if (
        typeof root.querySelector === "function" &&
        root.querySelector(selector)
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function countLinksInContainer(root) {
    if (typeof root.querySelectorAll !== "function") {
      return 0;
    }
    try {
      return root.querySelectorAll("a").length;
    } catch {
      return 0;
    }
  }

  /**
   * Applies domain-scoped procedural ad-badge rules (e.g. anti-adblock fallback cards
   * on Mail.ru / Dzen carrying explicit "Реклама" / "Реклама 0+" disclosure badges).
   */
  function applyProceduralRules(matchedAdSet) {
    const matchedProcedural = new Set();

    if (activeState.proceduralRules.length > 0) {
      for (const rule of activeState.proceduralRules) {
        let candidates;
        try {
          candidates = document.querySelectorAll(rule.containerSelector);
        } catch {
          continue;
        }

        for (let i = 0; i < candidates.length; i += 1) {
          const container = candidates[i];
          if (!isCandidateWrapperAllowed(container)) {
            continue;
          }
          if (
            rule.excludeSelector &&
            matchesExcludeSelector(container, rule.excludeSelector)
          ) {
            continue;
          }
          if (
            typeof rule.maxLinks === "number" &&
            countLinksInContainer(container) > rule.maxLinks
          ) {
            continue;
          }
          if (!hasAdBadgeInContainer(container)) {
            continue;
          }

          matchedProcedural.add(container);
          matchedAdSet.add(container);
          container.setAttribute(COLLAPSED_ATTR, "1");
          container.setAttribute(COLLAPSED_KIND_ATTR, "procedural");
          forceHideInlineDisplay(container);
        }
      }
    }

    // Restore any procedurally collapsed container whose content is no longer an ad
    try {
      const prevProcedural = document.querySelectorAll(
        `[${COLLAPSED_KIND_ATTR}="procedural"]`
      );
      for (let i = 0; i < prevProcedural.length; i += 1) {
        const el = prevProcedural[i];
        if (!matchedProcedural.has(el)) {
          el.removeAttribute(COLLAPSED_ATTR);
          el.removeAttribute(COLLAPSED_KIND_ATTR);
          restoreInlineDisplay(el);
        }
      }
    } catch {
      // Ignore
    }
  }

  function getActiveAdNodes() {
    const builtIn = [
      ...BASE_COSMETIC_SELECTORS,
      ...activeState.siteSelectors,
    ];
    const matched = querySelectorSafeAll(builtIn);

    for (const sel of activeState.customSelectors) {
      try {
        const nodes = document.querySelectorAll(sel);
        for (let i = 0; i < nodes.length; i += 1) {
          matched.add(nodes[i]);
        }
      } catch {
        // Ignore invalid user selector
      }
    }

    try {
      const blockedMedia = document.querySelectorAll(
        `[${COLLAPSED_KIND_ATTR}="blocked-media"], [${COLLAPSED_KIND_ATTR}="procedural"]`
      );
      for (let i = 0; i < blockedMedia.length; i += 1) {
        matched.add(blockedMedia[i]);
      }
    } catch {
      // Ignore
    }

    return matched;
  }

  function getDomDepth(el) {
    let depth = 0;
    let cur = el;
    while (cur && cur.parentElement) {
      depth += 1;
      cur = cur.parentElement;
    }
    return depth;
  }

  function containsAnyAdNode(wrapper, matchedAdSet) {
    for (const adNode of matchedAdSet) {
      if (
        adNode !== wrapper &&
        typeof wrapper.contains === "function" &&
        wrapper.contains(adNode)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Un-collapses previously collapsed wrapper elements if an SPA mounted real
   * content inside them or removed the ad slot.
   */
  function recheckCollapsedWrappers(matchedAdSet) {
    let wrappers;
    try {
      wrappers = Array.from(
        document.querySelectorAll(`[${COLLAPSED_KIND_ATTR}="wrapper"]`)
      );
    } catch {
      return;
    }

    if (wrappers.length === 0) {
      return;
    }

    wrappers.sort((a, b) => getDomDepth(b) - getDomDepth(a));

    for (const wrapper of wrappers) {
      if (
        !containsAnyAdNode(wrapper, matchedAdSet) ||
        !isPureAdWrapper(wrapper, matchedAdSet)
      ) {
        wrapper.removeAttribute(COLLAPSED_ATTR);
        wrapper.removeAttribute(COLLAPSED_KIND_ATTR);
        restoreInlineDisplay(wrapper);
      }
    }
  }

  function collapseEmptyAncestors(startEl, matchedAdSet) {
    let current = startEl.parentElement;
    let depth = 0;

    while (current && depth < MAX_WRAPPER_DEPTH) {
      if (matchedAdSet.has(current)) {
        forceHideInlineDisplay(current);
        current = current.parentElement;
        depth += 1;
        continue;
      }

      if (current.getAttribute(COLLAPSED_ATTR) === "1") {
        forceHideInlineDisplay(current);
        current = current.parentElement;
        depth += 1;
        continue;
      }

      if (!isPureAdWrapper(current, matchedAdSet)) {
        break;
      }

      current.setAttribute(COLLAPSED_ATTR, "1");
      current.setAttribute(COLLAPSED_KIND_ATTR, "wrapper");
      forceHideInlineDisplay(current);
      current = current.parentElement;
      depth += 1;
    }
  }

  function runCollapsePass() {
    collapseTimer = null;
    if (!activeState.cosmeticActive || !document.documentElement) {
      return;
    }

    ensureCosmeticIntegrity();

    const matchedAdSet = getActiveAdNodes();
    applyProceduralRules(matchedAdSet);
    recheckCollapsedWrappers(matchedAdSet);

    for (const adNode of matchedAdSet) {
      forceHideInlineDisplay(adNode);
      collapseEmptyAncestors(adNode, matchedAdSet);
    }
  }

  function scheduleCollapsePass() {
    if (!activeState.cosmeticActive) {
      return;
    }
    if (collapseTimer !== null) {
      return;
    }
    collapseTimer = setTimeout(runCollapsePass, COLLAPSE_DEBOUNCE_MS);
  }

  function clearSweepTimers() {
    for (const id of sweepTimers) {
      clearTimeout(id);
    }
    sweepTimers = [];
  }

  function schedulePostLoadSweeps() {
    clearSweepTimers();
    sweepTimers.push(setTimeout(runCollapsePass, 400));
    sweepTimers.push(setTimeout(runCollapsePass, 1500));
    sweepTimers.push(setTimeout(runCollapsePass, 3000));
  }

  function clearCollapsedMarkers() {
    if (collapseTimer !== null) {
      clearTimeout(collapseTimer);
      collapseTimer = null;
    }
    clearSweepTimers();
    try {
      const collapsed = document.querySelectorAll(
        `[${COLLAPSED_ATTR}="1"], [${INLINE_OVERRIDE_ATTR}="1"]`
      );
      for (let i = 0; i < collapsed.length; i += 1) {
        collapsed[i].removeAttribute(COLLAPSED_ATTR);
        collapsed[i].removeAttribute(COLLAPSED_KIND_ATTR);
        restoreInlineDisplay(collapsed[i]);
      }
    } catch {
      // Ignore
    }
  }

  function handleResourceError(event) {
    if (!activeState.cosmeticActive) {
      return;
    }
    const target = event && event.target;
    if (!target || target.nodeType !== 1) {
      return;
    }
    const tag = target.tagName;
    if (tag !== "IMG" && tag !== "IFRAME" && tag !== "OBJECT" && tag !== "EMBED") {
      return;
    }
    const src =
      target.currentSrc ||
      (typeof target.getAttribute === "function"
        ? target.getAttribute("src") || target.getAttribute("data") || ""
        : "");
    if (!src || !AD_RESOURCE_URL_RE.test(src)) {
      return;
    }

    target.setAttribute(COLLAPSED_ATTR, "1");
    target.setAttribute(COLLAPSED_KIND_ATTR, "blocked-media");
    forceHideInlineDisplay(target);
    scheduleCollapsePass();
  }

  function startObserver() {
    if (!lifecycleBound) {
      lifecycleBound = true;
      window.addEventListener("error", handleResourceError, true);
      if (document.readyState === "loading") {
        document.addEventListener(
          "DOMContentLoaded",
          () => {
            ensureCosmeticIntegrity();
            runCollapsePass();
            schedulePostLoadSweeps();
          },
          { once: true }
        );
      }
      window.addEventListener(
        "load",
        () => {
          ensureCosmeticIntegrity();
          runCollapsePass();
          schedulePostLoadSweeps();
        },
        { once: true }
      );
    }

    if (typeof MutationObserver === "undefined") {
      return;
    }
    const root = document.documentElement;
    if (!root) {
      return;
    }

    if (!rootAttrObserver) {
      rootAttrObserver = new MutationObserver(() => {
        if (activeState.cosmeticActive) {
          ensureCosmeticIntegrity();
        }
      });
      rootAttrObserver.observe(root, {
        attributes: true,
        attributeFilter: [
          "data-cleanpage-cosmetic",
          "data-cleanpage-annoyances",
        ],
      });
    }

    if (!mutationObserver) {
      mutationObserver = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i += 1) {
          if (
            mutations[i].addedNodes.length > 0 ||
            mutations[i].removedNodes.length > 0
          ) {
            scheduleCollapsePass();
            return;
          }
        }
      });
      mutationObserver.observe(root, { childList: true, subtree: true });
    }
  }

  function stopObserver() {
    if (mutationObserver) {
      mutationObserver.disconnect();
      mutationObserver = null;
    }
    if (rootAttrObserver) {
      rootAttrObserver.disconnect();
      rootAttrObserver = null;
    }
    clearCollapsedMarkers();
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
    const siteSelectors = cosmeticActive
      ? getSiteSelectorsForHost(currentHost, SITE_COSMETIC_SELECTORS)
      : [];
    const customSelectors = cosmeticActive
      ? resolveCustomSelectorsForHost(settings.customSelectors, currentHost)
      : [];
    const proceduralRules = cosmeticActive
      ? getProceduralRulesForHost(currentHost, SITE_PROCEDURAL_RULES)
      : [];

    activeState = {
      cosmeticActive,
      annoyancesActive,
      currentHost,
      siteSelectors,
      siteCss: buildScopedCssText(siteSelectors),
      customSelectors,
      customCss: buildScopedCssText(customSelectors),
      proceduralRules,
    };

    const root = document.documentElement;
    if (!root) return;

    if (cosmeticActive) {
      ensureCosmeticIntegrity();
      startObserver();
      runCollapsePass();
      schedulePostLoadSweeps();
    } else {
      stopObserver();
      root.removeAttribute("data-cleanpage-cosmetic");
      root.removeAttribute("data-cleanpage-annoyances");
      removeStyleById(SITE_STYLE_ID);
      removeStyleById(CUSTOM_STYLE_ID);
    }
  }

  function countHiddenElements() {
    if (!activeState.cosmeticActive) {
      return 0;
    }

    const matchedNodes = getActiveAdNodes();

    if (activeState.annoyancesActive) {
      const annoyanceNodes = querySelectorSafeAll(ANNOYANCE_SELECTORS);
      for (const node of annoyanceNodes) {
        matchedNodes.add(node);
      }
    }

    try {
      const collapsed = document.querySelectorAll(`[${COLLAPSED_ATTR}="1"]`);
      for (let i = 0; i < collapsed.length; i += 1) {
        matchedNodes.add(collapsed[i]);
      }
    } catch {
      // Ignore
    }

    // Count only top-most hidden elements so nested ad wrappers count once per ad slot
    let topLevelCount = 0;
    for (const node of matchedNodes) {
      let ancestor = node.parentElement;
      let hasMatchedAncestor = false;
      while (ancestor) {
        if (matchedNodes.has(ancestor)) {
          hasMatchedAncestor = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (!hasMatchedAncestor) {
        topLevelCount += 1;
      }
    }

    return topLevelCount;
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
