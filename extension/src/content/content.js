(() => {
  const STORAGE_KEY = "cleanpage_settings_v1";
  const SITE_STYLE_ID = "cleanpage-site-cosmetic-style";
  const CUSTOM_STYLE_ID = "cleanpage-custom-selectors-style";
  const COLLAPSED_ATTR = "data-cleanpage-collapsed";
  const COLLAPSED_KIND_ATTR = "data-cleanpage-collapsed-kind";
  const COLLAPSE_DEBOUNCE_MS = 80;
  const MAX_WRAPPER_DEPTH = 4;
  const MAX_SUBTREE_NODES = 40;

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

  const PLACEHOLDER_HINT_RE =
    /(?:^|[-_\s])(?:placeholder|skeleton|shimmer|loader|loading|loads|adfox|ad-slot|ad-wrapper|ad-container|ad-banner|ad-box|ad-unit|ad-label|ads|banner-wrapper|banner-container|header-banner|above-header|half-page|medium-rectangle|roxot)(?:$|[-_\s])/i;

  const AD_RESOURCE_URL_RE =
    /(?:doubleclick\.net|googlesyndication\.com|googleadservices\.com|adnxs\.com|criteo\.(?:com|net)|an\.yandex\.[a-z.]+|yabs\.yandex\.[a-z.]+|yandex\.[a-z.]+\/(?:ads|adfox|an)\/|get-adfox-content|adfox\.ru|adriver\.ru|ad\.mail\.ru|skcrtxr\.com|taboola\.com|outbrain\.com|mgid\.com|amazon-adsystem\.com|pubmatic\.com|rubiconproject\.com|openx\.net|smartadserver\.com|teads\.tv)/i;

  let activeState = {
    cosmeticActive: false,
    annoyancesActive: false,
    currentHost: "",
    siteSelectors: [],
    customSelectors: [],
  };

  let mutationObserver = null;
  let collapseTimer = null;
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

  function removeStyleById(styleId) {
    const existing = document.getElementById(styleId);
    if (existing) {
      existing.remove();
    }
  }

  function applyScopedStyle(styleId, selectors) {
    removeStyleById(styleId);
    if (!Array.isArray(selectors) || selectors.length === 0) {
      return;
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

    if (validRules.length === 0) {
      return;
    }

    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = validRules.join("\n");
    (document.head || document.documentElement).appendChild(style);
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
    // If image hasn't finished loading yet, do not assume it's a dead placeholder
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

      // Non-ad sibling element: inspect its subtree for any real content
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

    // Fast path: try combined selector query first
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
        `[${COLLAPSED_KIND_ATTR}="blocked-media"]`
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
      if (adNode !== wrapper && typeof wrapper.contains === "function" && wrapper.contains(adNode)) {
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

    // Check deepest wrappers first so un-collapsing propagates cleanly upward
    wrappers.sort((a, b) => getDomDepth(b) - getDomDepth(a));

    for (const wrapper of wrappers) {
      if (
        !containsAnyAdNode(wrapper, matchedAdSet) ||
        !isPureAdWrapper(wrapper, matchedAdSet)
      ) {
        wrapper.removeAttribute(COLLAPSED_ATTR);
        wrapper.removeAttribute(COLLAPSED_KIND_ATTR);
      }
    }
  }

  function collapseEmptyAncestors(startEl, matchedAdSet) {
    let current = startEl.parentElement;
    let depth = 0;

    while (current && depth < MAX_WRAPPER_DEPTH) {
      if (matchedAdSet.has(current)) {
        current = current.parentElement;
        depth += 1;
        continue;
      }

      if (current.getAttribute(COLLAPSED_ATTR) === "1") {
        current = current.parentElement;
        depth += 1;
        continue;
      }

      if (!isPureAdWrapper(current, matchedAdSet)) {
        break;
      }

      current.setAttribute(COLLAPSED_ATTR, "1");
      current.setAttribute(COLLAPSED_KIND_ATTR, "wrapper");
      current = current.parentElement;
      depth += 1;
    }
  }

  function runCollapsePass() {
    collapseTimer = null;
    if (!activeState.cosmeticActive || !document.documentElement) {
      return;
    }

    const matchedAdSet = getActiveAdNodes();
    recheckCollapsedWrappers(matchedAdSet);

    for (const adNode of matchedAdSet) {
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

  function clearCollapsedMarkers() {
    if (collapseTimer !== null) {
      clearTimeout(collapseTimer);
      collapseTimer = null;
    }
    try {
      const collapsed = document.querySelectorAll(`[${COLLAPSED_ATTR}="1"]`);
      for (let i = 0; i < collapsed.length; i += 1) {
        collapsed[i].removeAttribute(COLLAPSED_ATTR);
        collapsed[i].removeAttribute(COLLAPSED_KIND_ATTR);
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
    scheduleCollapsePass();
  }

  function startObserver() {
    if (!lifecycleBound) {
      lifecycleBound = true;
      window.addEventListener("error", handleResourceError, true);
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", runCollapsePass, {
          once: true,
        });
      }
      window.addEventListener("load", runCollapsePass, { once: true });
    }

    if (mutationObserver || typeof MutationObserver === "undefined") {
      return;
    }
    const root = document.documentElement;
    if (!root) {
      return;
    }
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

  function stopObserver() {
    if (mutationObserver) {
      mutationObserver.disconnect();
      mutationObserver = null;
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

    activeState = {
      cosmeticActive,
      annoyancesActive,
      currentHost,
      siteSelectors,
      customSelectors,
    };

    const root = document.documentElement;
    if (!root) return;

    if (cosmeticActive) {
      root.setAttribute("data-cleanpage-cosmetic", "on");
      applyScopedStyle(SITE_STYLE_ID, siteSelectors);
      applyScopedStyle(CUSTOM_STYLE_ID, customSelectors);
      startObserver();
      runCollapsePass();
    } else {
      root.removeAttribute("data-cleanpage-cosmetic");
      removeStyleById(SITE_STYLE_ID);
      removeStyleById(CUSTOM_STYLE_ID);
      stopObserver();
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
