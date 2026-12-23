import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONTENT_JS_PATH = path.join(ROOT, "extension/src/content/content.js");
const CONTENT_JS_SOURCE = fs.readFileSync(CONTENT_JS_PATH, "utf8");

/**
 * Lightweight mock DOM sufficient to run extension/src/content/content.js
 * verbatim inside node:vm and verify selector matching + wrapper collapsing.
 */
class MockTextNode {
  constructor(value) {
    this.nodeType = 3;
    this.nodeValue = String(value);
    this.parentElement = null;
  }
}

class MockElement {
  constructor(tagName, attrs = {}) {
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map();
    this.childNodes = [];
    this.parentElement = null;
    this.naturalWidth = 0;
    this.naturalHeight = 0;
    this.complete = true;
    this.currentSrc = "";
    this.disabled = false;
    this._textContent = null;
    this._inlineStyle = new Map();
    this.style = {
      getPropertyValue: (prop) => this._inlineStyle.get(prop)?.value || "",
      getPropertyPriority: (prop) => this._inlineStyle.get(prop)?.priority || "",
      setProperty: (prop, value, priority = "") => {
        this._inlineStyle.set(prop, { value: String(value), priority: String(priority) });
      },
      removeProperty: (prop) => {
        this._inlineStyle.delete(prop);
      },
    };

    for (const [key, value] of Object.entries(attrs)) {
      if (key === "naturalWidth" || key === "naturalHeight" || key === "complete" || key === "currentSrc") {
        this[key] = value;
      } else {
        this.setAttribute(key, value);
      }
    }
  }

  get id() {
    return this.attributes.get("id") || "";
  }

  set id(val) {
    this.setAttribute("id", val);
  }

  get className() {
    return this.attributes.get("class") || "";
  }

  set className(val) {
    this.setAttribute("class", val);
  }

  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }

  get textContent() {
    if (this._textContent !== null) {
      return this._textContent;
    }
    return this.childNodes
      .map((n) => (n.nodeType === 3 ? n.nodeValue : n.textContent))
      .join("");
  }

  set textContent(val) {
    this._textContent = String(val);
    this.childNodes = val ? [new MockTextNode(val)] : [];
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  appendChild(child) {
    if (child.parentElement) {
      child.parentElement.removeChild(child);
    }
    child.parentElement = this;
    this.childNodes.push(child);
    return child;
  }

  removeChild(child) {
    const idx = this.childNodes.indexOf(child);
    if (idx !== -1) {
      this.childNodes.splice(idx, 1);
      child.parentElement = null;
    }
    return child;
  }

  remove() {
    if (this.parentElement) {
      this.parentElement.removeChild(this);
    }
  }

  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  matches(selectorString) {
    const selectors = splitTopLevelCommas(selectorString)
      .map((s) => s.trim())
      .filter(Boolean);
    return selectors.some((sel) => matchesSimpleSelector(this, sel));
  }

  querySelectorAll(selectorString) {
    const selectors = splitTopLevelCommas(selectorString)
      .map((s) => s.trim())
      .filter(Boolean);
    const matched = [];
    const walk = (node) => {
      for (const child of node.children) {
        for (const sel of selectors) {
          if (matchesSimpleSelector(child, sel)) {
            matched.push(child);
            break;
          }
        }
        walk(child);
      }
    };
    walk(this);
    return matched;
  }

  querySelector(selectorString) {
    return this.querySelectorAll(selectorString)[0] || null;
  }
}

function matchesSimpleSelector(el, rawPart) {
  let part = rawPart.trim();
  if (!part) return false;

  // Handle :has(...) (both direct-child `> ...` and descendant selectors)
  const hasIdx = part.indexOf(":has(");
  if (hasIdx !== -1 && part.endsWith(")")) {
    const basePart = part.slice(0, hasIdx).trim();
    const inner = part.slice(hasIdx + 5, -1).trim();
    if (basePart && !matchesSimpleSelector(el, basePart)) {
      return false;
    }
    if (inner.startsWith(">")) {
      const rest = inner.slice(1).trim();
      const parts = rest.split(/\s*>\s*/);
      let candidates = el.children;
      for (let i = 0; i < parts.length; i += 1) {
        const nextCandidates = [];
        for (const c of candidates) {
          if (matchesSimpleSelector(c, parts[i])) {
            if (i === parts.length - 1) return true;
            nextCandidates.push(...c.children);
          }
        }
        candidates = nextCandidates;
      }
      return false;
    }
    // Descendant match inside :has(...)
    const stack = [...el.children];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (matchesSimpleSelector(cur, inner)) return true;
      stack.push(...cur.children);
    }
    return false;
  }

  // Handle top-level direct child combinator `A > B` (outside parentheses)
  let parenDepth = 0;
  let splitIdx = -1;
  for (let i = 0; i < part.length; i += 1) {
    const ch = part[i];
    if (ch === "(" || ch === "[") parenDepth += 1;
    else if (ch === ")" || ch === "]") parenDepth -= 1;
    else if (ch === ">" && parenDepth === 0) {
      splitIdx = i;
      break;
    }
  }
  if (splitIdx !== -1) {
    const parentSel = part.slice(0, splitIdx).trim();
    const childSel = part.slice(splitIdx + 1).trim();
    return Boolean(
      el.parentElement &&
        matchesSimpleSelector(el, childSel) &&
        matchesSimpleSelector(el.parentElement, parentSel)
    );
  }

  // Handle top-level descendant combinator `A B` (outside parentheses/brackets)
  let spaceIdx = -1;
  parenDepth = 0;
  for (let i = 0; i < part.length; i += 1) {
    const ch = part[i];
    if (ch === "(" || ch === "[") parenDepth += 1;
    else if (ch === ")" || ch === "]") parenDepth -= 1;
    else if (ch === " " && parenDepth === 0) {
      spaceIdx = i;
      break;
    }
  }
  if (spaceIdx !== -1) {
    const ancestorSel = part.slice(0, spaceIdx).trim();
    const selfSel = part.slice(spaceIdx + 1).trim();
    if (!matchesSimpleSelector(el, selfSel)) {
      return false;
    }
    let cur = el.parentElement;
    while (cur) {
      if (matchesSimpleSelector(cur, ancestorSel)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  // Extract attribute selectors [...]
  const attrChecks = [];
  part = part.replace(/\[([^\]]+)\]/g, (_, expr) => {
    const m = expr.match(/^([a-zA-Z0-9_-]+)(?:(\^=|\*=|=)"([^"]*)")?$/);
    if (m) {
      attrChecks.push({ name: m[1], op: m[2] || null, val: m[3] ?? "" });
    }
    return "";
  });

  // Extract classes and id
  const idMatch = part.match(/#([a-zA-Z0-9_-]+)/);
  const expectedId = idMatch ? idMatch[1] : null;
  part = part.replace(/#[a-zA-Z0-9_-]+/g, "");

  const classes = [];
  part = part.replace(/\.([a-zA-Z0-9_-]+)/g, (_, cls) => {
    classes.push(cls);
    return "";
  });

  const expectedTag = part.trim().toUpperCase();
  if (expectedTag && el.tagName !== expectedTag) {
    return false;
  }
  if (expectedId && el.id !== expectedId) {
    return false;
  }
  if (classes.length > 0) {
    const elClasses = new Set(el.className.split(/\s+/).filter(Boolean));
    for (const cls of classes) {
      if (!elClasses.has(cls)) return false;
    }
  }
  for (const check of attrChecks) {
    const actual = el.getAttribute(check.name);
    if (actual === null) return false;
    if (check.op === "=" && actual !== check.val) return false;
    if (check.op === "^=" && !actual.startsWith(check.val)) return false;
    if (check.op === "*=" && !actual.includes(check.val)) return false;
  }
  return true;
}

function splitTopLevelCommas(selectorList) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i];
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(selectorList.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(selectorList.slice(start));
  return parts;
}

function createHarness({ hostname = "example.com", settings = null } = {}) {
  const html = new MockElement("html");
  const head = new MockElement("head");
  const body = new MockElement("body");
  html.appendChild(head);
  html.appendChild(body);

  const windowListeners = new Map();
  const storageListeners = [];
  const messageListeners = [];
  let observerCallback = null;
  let attrObserverCallback = null;
  let observerDisconnected = false;
  let attrObserverDisconnected = false;

  function walkElements(root, cb) {
    for (const child of root.children) {
      cb(child);
      walkElements(child, cb);
    }
  }

  const documentMock = {
    documentElement: html,
    head,
    body,
    readyState: "complete",
    createElement(tag) {
      return new MockElement(tag);
    },
    getElementById(id) {
      let found = null;
      walkElements(html, (el) => {
        if (!found && el.id === id) found = el;
      });
      return found;
    },
    querySelectorAll(selectorString) {
      const selectors = splitTopLevelCommas(selectorString)
        .map((s) => s.trim())
        .filter(Boolean);
      const matched = [];
      walkElements(html, (el) => {
        for (const sel of selectors) {
          if (matchesSimpleSelector(el, sel)) {
            matched.push(el);
            break;
          }
        }
      });
      return matched;
    },
    addEventListener() {},
  };

  class MockMutationObserver {
    constructor(cb) {
      this._cb = cb;
      this._isAttr = false;
    }
    observe(_target, options = {}) {
      if (options.attributes) {
        this._isAttr = true;
        attrObserverCallback = this._cb;
        attrObserverDisconnected = false;
      } else {
        observerCallback = this._cb;
        observerDisconnected = false;
      }
    }
    disconnect() {
      if (this._isAttr) {
        attrObserverDisconnected = true;
      } else {
        observerDisconnected = true;
      }
    }
  }

  const windowMock = {
    location: { hostname },
    addEventListener(type, fn) {
      const list = windowListeners.get(type) || [];
      list.push(fn);
      windowListeners.set(type, list);
    },
  };
  windowMock.top = windowMock;

  const chromeMock = {
    runtime: {
      lastError: null,
      onMessage: {
        addListener(fn) {
          messageListeners.push(fn);
        },
      },
    },
    storage: {
      sync: {
        get(_key, cb) {
          cb({ cleanpage_settings_v1: settings });
        },
      },
      onChanged: {
        addListener(fn) {
          storageListeners.push(fn);
        },
      },
    },
  };

  const pendingTimers = [];
  const sandbox = {
    window: windowMock,
    document: documentMock,
    chrome: chromeMock,
    MutationObserver: MockMutationObserver,
    setTimeout(fn) {
      const id = pendingTimers.length + 1;
      pendingTimers.push({ id, fn, cleared: false });
      return id;
    },
    clearTimeout(id) {
      const entry = pendingTimers.find((t) => t.id === id);
      if (entry) entry.cleared = true;
    },
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
  };

  function runScript() {
    vm.runInNewContext(CONTENT_JS_SOURCE, sandbox);
  }

  function flushTimers() {
    while (pendingTimers.length > 0) {
      const next = pendingTimers.shift();
      if (!next.cleared) next.fn();
    }
  }

  function triggerMutation(added = [new MockElement("div")], removed = []) {
    if (observerCallback && !observerDisconnected) {
      observerCallback([{ addedNodes: added, removedNodes: removed }]);
    }
    flushTimers();
  }

  function triggerRootAttrMutation() {
    if (attrObserverCallback && !attrObserverDisconnected) {
      attrObserverCallback([{ type: "attributes" }]);
    }
  }

  function emitSettingsChange(nextSettings) {
    for (const listener of storageListeners) {
      listener(
        { cleanpage_settings_v1: { newValue: nextSettings } },
        "sync"
      );
    }
  }

  function emitWindowError(target) {
    const listeners = windowListeners.get("error") || [];
    for (const fn of listeners) {
      fn({ target });
    }
    flushTimers();
  }

  function getCosmeticCount() {
    let count = null;
    for (const listener of messageListeners) {
      listener({ type: "GET_COSMETIC_COUNT" }, null, (resp) => {
        count = resp.count;
      });
    }
    return count;
  }

  return {
    html,
    head,
    body,
    documentMock,
    runScript,
    flushTimers,
    triggerMutation,
    triggerRootAttrMutation,
    emitSettingsChange,
    emitWindowError,
    getCosmeticCount,
    isObserverDisconnected: () => observerDisconnected,
  };
}

function el(tag, attrs = {}, children = []) {
  const node = new MockElement(tag, attrs);
  for (const child of children) {
    if (typeof child === "string") {
      node.appendChild(new MockTextNode(child));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

test("Habr top banner and sidebar skeleton placeholders collapse completely without affecting real widgets", () => {
  const h = createHarness({ hostname: "habr.com" });

  // Replicate exact Habr DOM structure inspected from https://habr.com/en/feed/
  const topBannerWrapper = el("div", { class: "header-banner-wrapper" }, [
    el("div", { class: "element-wrapper above-header" }, [
      el("div", { class: "placeholder-wrapper banner-container__placeholder" }, [
        el("div", { class: "adfox-banner-placeholder above-header" }, [
          el("div", { class: "image loads" }),
        ]),
      ]),
      el("div", {
        id: "adfox_177669558316519013_aboveHeader_abc",
        class: "banner-target tm-header-banner",
      }),
    ]),
  ]);

  const headerNav = el("header", { class: "tm-header" }, [
    el("nav", {}, [el("a", { href: "/en/feed/" }, ["Habr"])]),
  ]);

  const sidebarAdBlock = el("div", { class: "block" }, [
    el("div", { class: "element-wrapper half-page" }, [
      el("div", { class: "placeholder-wrapper banner-container__placeholder" }, [
        el("div", { class: "adfox-banner-placeholder half-page" }, [
          el("div", { class: "image loads" }),
          el("div", { class: "lines" }, [
            el("div", { class: "line loads" }),
            el("div", { class: "line loads" }),
          ]),
        ]),
      ]),
      el("div", {
        id: "adfox_164725680533065327_sidebarBanner_xyz",
        class: "banner-target",
      }),
    ]),
  ]);

  const readingNowWidget = el("section", { class: "tm-block" }, [
    el("h2", {}, ["Reading now"]),
    el("a", { href: "/en/articles/1/" }, ["How to build a Chrome extension"]),
  ]);

  const sidebarBlockWrapper = el("div", { class: "block-wrapper" }, [
    sidebarAdBlock,
    readingNowWidget,
  ]);

  const endlessAdOnlyWrapper = el("div", { class: "block-wrapper endless-block" }, [
    el("div", { class: "block" }, [
      el("div", { class: "element-wrapper medium-rectangle" }, [
        el("div", { class: "placeholder-wrapper banner-container__placeholder" }, [
          el("div", { class: "adfox-banner-placeholder medium-rectangle" }),
        ]),
      ]),
    ]),
  ]);

  const layout = el("div", { class: "tm-layout__wrapper" }, [
    topBannerWrapper,
    headerNav,
    el("main", { class: "tm-layout__container" }, [
      el("article", {}, [el("h1", {}, ["Main feed article"])]),
      el("div", { class: "tm-page__sidebar" }, [
        sidebarBlockWrapper,
        endlessAdOnlyWrapper,
      ]),
    ]),
  ]);

  h.body.appendChild(layout);
  h.runScript();

  // Site-specific stylesheet for habr.com is injected
  const siteStyle = h.documentMock.getElementById("cleanpage-site-cosmetic-style");
  assert.ok(siteStyle, "Expected site-specific style tag on habr.com");
  assert.ok(siteStyle.textContent.includes(".header-banner-wrapper"));

  // Ad-only wrapper collapses; mixed sidebar wrapper and real content stay untouched
  assert.equal(endlessAdOnlyWrapper.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(sidebarBlockWrapper.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(readingNowWidget.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(headerNav.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(layout.getAttribute("data-cleanpage-collapsed"), null);

  // Top-level hidden slot count: 1 top banner + 1 sidebar ad block + 1 endless ad wrapper = 3
  assert.equal(h.getCosmeticCount(), 3);
});

test("Generic site collapses ad wrappers with 'Реклама'/'Advertisement' label or skeleton sibling, without site-specific rules", () => {
  const h = createHarness({ hostname: "random-news.example" });

  const labeledCard = el("section", { class: "promo-card" }, [
    el("span", { class: "caption" }, ["Реклама"]),
    el("div", { id: "yandex_rtb_R-A-999999-1" }),
  ]);

  const skeletonSlot = el("div", { class: "outer-slot" }, [
    el("div", { class: "card-skeleton" }, [
      el("div", { class: "shimmer" }),
    ]),
    el("ins", { class: "adsbygoogle" }),
  ]);

  const realArticleWithAd = el("div", { class: "article-column" }, [
    el("h2", {}, ["Real news headline"]),
    el("p", {}, ["Important article body text."]),
    el("div", { id: "div-gpt-ad-12345" }),
  ]);

  const containerWithMountPoint = el("div", { class: "feed-shell" }, [
    el("div", { id: "div-gpt-ad-67890" }),
    el("div", { id: "comments-mount" }),
  ]);

  h.body.appendChild(labeledCard);
  h.body.appendChild(skeletonSlot);
  h.body.appendChild(realArticleWithAd);
  h.body.appendChild(containerWithMountPoint);

  h.runScript();

  // No site-specific style on unknown domain
  assert.equal(
    h.documentMock.getElementById("cleanpage-site-cosmetic-style"),
    null
  );

  // Pure ad wrappers collapse completely
  assert.equal(labeledCard.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(skeletonSlot.getAttribute("data-cleanpage-collapsed"), "1");

  // Real content & unrelated mount points are NEVER collapsed
  assert.equal(realArticleWithAd.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(
    containerWithMountPoint.getAttribute("data-cleanpage-collapsed"),
    null
  );
});

test("SPA self-healing: collapsed wrapper restores immediately when real content mounts into it", () => {
  const h = createHarness({ hostname: "spa-site.example" });

  const adNode = el("div", { id: "yandex_rtb_R-A-111-1" });
  const reusableSlot = el("div", { class: "slot-box" }, [adNode]);
  h.body.appendChild(reusableSlot);
  h.runScript();

  assert.equal(reusableSlot.getAttribute("data-cleanpage-collapsed"), "1");

  // SPA swaps ad slot for real content
  reusableSlot.removeChild(adNode);
  const realWidget = el("h3", {}, ["Trending posts"]);
  reusableSlot.appendChild(realWidget);
  h.triggerMutation([realWidget], [adNode]);

  assert.equal(reusableSlot.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(reusableSlot.getAttribute("data-cleanpage-collapsed-kind"), null);
});

test("Blocked ad image error collapses its wrapper while non-ad broken image is untouched", () => {
  const h = createHarness({ hostname: "blog.example" });

  const adImg = el("img", {
    src: "https://avatars.mds.yandex.net/get-adfox-content/12345/banner.png",
  });
  const adBox = el("div", { class: "top-slot" }, [
    el("a", { href: "https://an.yandex.ru/click" }, [adImg]),
  ]);

  const avatarImg = el("img", {
    src: "https://blog.example/images/avatar.png",
  });
  const profileBox = el("div", { class: "profile-card" }, [avatarImg]);

  h.body.appendChild(adBox);
  h.body.appendChild(profileBox);
  h.runScript();

  h.emitWindowError(adImg);
  h.emitWindowError(avatarImg);

  assert.equal(adImg.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(adImg.getAttribute("data-cleanpage-collapsed-kind"), "blocked-media");
  assert.equal(adBox.getAttribute("data-cleanpage-collapsed"), "1");

  assert.equal(avatarImg.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(profileBox.getAttribute("data-cleanpage-collapsed"), null);
});

test("Custom domain-scoped selectors and allowlist pause/resume work cleanly", () => {
  const h = createHarness({
    hostname: "habr.com",
    settings: {
      enabled: true,
      cosmeticFiltering: true,
      categories: { annoyances: true },
      allowlist: [],
      customSelectors: [
        "habr.com##.custom-habr-promo",
        "other.example##.should-not-apply",
        ".global-custom-ad",
      ],
    },
  });

  const wrapper = el("div", { class: "outer-promo" }, [
    el("div", { class: "custom-habr-promo" }),
  ]);
  h.body.appendChild(wrapper);
  h.runScript();

  const customStyle = h.documentMock.getElementById(
    "cleanpage-custom-selectors-style"
  );
  assert.ok(customStyle);
  assert.ok(customStyle.textContent.includes(".custom-habr-promo"));
  assert.ok(customStyle.textContent.includes(".global-custom-ad"));
  assert.equal(customStyle.textContent.includes(".should-not-apply"), false);
  assert.equal(wrapper.getAttribute("data-cleanpage-collapsed"), "1");

  // Pause protection on habr.com via allowlist -> all styles and markers clean up
  h.emitSettingsChange({
    enabled: true,
    cosmeticFiltering: true,
    categories: { annoyances: true },
    allowlist: ["habr.com"],
    customSelectors: ["habr.com##.custom-habr-promo"],
  });

  assert.equal(h.html.getAttribute("data-cleanpage-cosmetic"), null);
  assert.equal(
    h.documentMock.getElementById("cleanpage-site-cosmetic-style"),
    null
  );
  assert.equal(
    h.documentMock.getElementById("cleanpage-custom-selectors-style"),
    null
  );
  assert.equal(wrapper.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(h.isObserverDisconnected(), true);
  assert.equal(h.getCosmeticCount(), 0);
});

test("Mail.ru top TGB banner, sidebar TGBV cards, fullscreen overlay, and Dzen RTB feed cards collapse without touching real widgets", () => {
  const h = createHarness({ hostname: "mail.ru" });

  // 1. Top horizontal banner under search bar (closed Shadow DOM Yandex Direct inside .tgb-wrapper)
  const topBannerSlot = el("div", {}, [
    el("div", { class: "tgb-wrapper__trap" }, [
      el("div", { class: "tgb-wrapper allow-overflow" }, [
        el("div", { class: "tgb-wrapper__container" }, [
          el("div", { class: "mailru-visibility-check", id: "mailru179802" }),
          el("div", { id: "yandex_ad_R-443824-159_1-pixel1" }, [
            el("div", { id: "yandex_ad_R-443824-159_1" }, [
              el("div", { class: "csr-uniq27" }),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);

  // 2. Left sidebar: Login + Ad Card + Horoscope widget
  const loginWidget = el("div", { class: "widget__container" }, [
    el("button", {}, ["Войти"]),
  ]);
  const sidebarAdWidget = el("div", { class: "widget__container" }, [
    el("div", {}, [
      el("div", { class: "tgbv-wrapper__trap" }, [
        el("div", { class: "tgbv-wrapper" }, [
          el("div", { class: "tgbv-wrapper__container" }, [
            el("div", { class: "mailru-visibility-check", id: "mailru179803" }, [
              el("div", { class: "trg-b-wrap trg-b-media", id: "trg-b-167" }),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);
  const horoscopeWidget = el("div", { class: "widget__container" }, [
    el("h3", {}, ["Гороскоп"]),
  ]);
  const leftCol = el("div", { class: "grid__lcol" }, [
    loginWidget,
    sidebarAdWidget,
    horoscopeWidget,
  ]);

  // 3. Dzen feed row with 1 RTB ad card and 1 real news card
  const adFeedCell = el("div", { class: "mailru-morda-desktop--feed__itemWrap-U8" }, [
    el("div", { class: "mailru-morda-desktop--feed__item-gh", id: "1329247693933" }, [
      el("div", { class: "mailru-morda-desktop--adaptive-card-grid__isMailru-1L" }, [
        el("div", { class: "mailru-morda-desktop--adaptive-card-grid__container-2l" }, [
          el(
            "article",
            {
              id: "card-rtb",
              "data-testid": "card-rtb",
              "aria-label": "Карточка рекламы",
            },
            [
              el("div", {
                "data-testid": "card-rtb-ad",
                "data-ad-type": "mytarget",
              }),
            ]
          ),
        ]),
      ]),
    ]),
  ]);
  const realFeedCell = el("div", { class: "mailru-morda-desktop--feed__itemWrap-U8" }, [
    el("article", {}, [el("h2", {}, ["Реальная новость"])]),
  ]);
  const zenRow = el("div", { class: "feed__row", "data-testid": "zen-row-0" }, [
    adFeedCell,
    realFeedCell,
  ]);

  // 4. Fullscreen interstitial ad overlay
  const fullscreenAdWrap = el("div", {}, [
    el("div", { class: "fullscreen-ad-wrapper" }, [
      el("div", { id: "ssp-b-241620174" }),
    ]),
  ]);

  const mainCol = el("div", { class: "grid__main-col" }, [
    topBannerSlot,
    zenRow,
  ]);
  h.body.appendChild(leftCol);
  h.body.appendChild(mainCol);
  h.body.appendChild(fullscreenAdWrap);

  h.runScript();

  const siteStyle = h.documentMock.getElementById("cleanpage-site-cosmetic-style");
  assert.ok(siteStyle, "Expected site-specific style tag on mail.ru");
  assert.ok(siteStyle.textContent.includes(".tgb-wrapper__trap"));
  assert.ok(siteStyle.textContent.includes(".widget__container:has(.tgbv-wrapper)"));
  assert.ok(
    siteStyle.textContent.includes(
      '[data-testid^="zen-row-"] > div:has([data-testid="card-rtb"])'
    )
  );

  // Outer empty wrappers collapse cleanly
  assert.equal(topBannerSlot.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(fullscreenAdWrap.getAttribute("data-cleanpage-collapsed"), "1");

  // Real widgets and feed rows stay untouched
  assert.equal(leftCol.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(loginWidget.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(horoscopeWidget.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(zenRow.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(realFeedCell.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(mainCol.getAttribute("data-cleanpage-collapsed"), null);

  // 4 distinct ad slots counted: top banner, sidebar card, Dzen RTB card, fullscreen overlay
  assert.equal(h.getCosmeticCount(), 4);
});

test("Mail.ru anti-adblock fallback cards (randomized classes, 'Реклама 0+', 'lavka.promo.page · Реклама', inline display !important) collapse without touching news mentioning 'рекламы'", () => {
  const h = createHarness({ hostname: "mail.ru" });

  // Obfuscated top banner under search bar (NO .tgb-wrapper!) with inline display:block !important
  const fallbackTopAd = el("div", { class: "rnd-x91a" }, [
    el("div", { class: "rnd-inner" }, [
      el("a", { href: "https://lavka.promo.page" }, [
        el("div", {}, ["Пример меню на день из готовых блюд и продуктов Лавки"]),
      ]),
      el("div", { class: "rnd-meta" }, ["lavka.promo.page · Реклама"]),
    ]),
  ]);
  fallbackTopAd.style.setProperty("display", "block", "important");

  // Real news list with a headline mentioning "рекламы" -> MUST NOT be hidden!
  const newsBlock = el("div", { class: "news-list" }, [
    el("a", { href: "/news/1" }, ["В России изменились правила рекламы в интернете"]),
    el("a", { href: "/news/2" }, ["Как работает реклама в поиске"]),
    el("a", { href: "/news/3" }, ["Обычная новость 3"]),
  ]);

  // Search bar -> MUST NOT be hidden
  const searchBlock = el("div", { class: "search-box" }, [
    el("form", {}, [el("input", { type: "search" })]),
  ]);

  const mainSlot = el("div", { slot: "main-column" }, [
    searchBlock,
    fallbackTopAd,
    newsBlock,
  ]);
  const mainCol = el("div", { class: "grid__main-col" }, [mainSlot]);

  // Obfuscated left sidebar card (NO .tgbv-wrapper!) with "Реклама 0+" badge
  const fallbackSidebarAd = el("div", { class: "widget__container rnd-k12" }, [
    el("div", { class: "rnd-card" }, [
      el("span", { class: "rnd-badge" }, ["Реклама 0+"]),
      el("div", {}, ["Участвуй в Елке желаний"]),
      el("a", { href: "https://елкажеланий.рф" }, ["Подробнее"]),
    ]),
  ]);
  const horoscopeCard = el("div", { class: "widget__container" }, [
    el("div", {}, ["Гороскоп"]),
  ]);
  const leftCol = el("div", { class: "grid__lcol" }, [
    fallbackSidebarAd,
    horoscopeCard,
  ]);

  h.body.appendChild(leftCol);
  h.body.appendChild(mainCol);
  h.runScript();

  // Both obfuscated anti-adblock cards are procedurally collapsed + inline display overridden
  assert.equal(fallbackTopAd.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(fallbackTopAd.getAttribute("data-cleanpage-collapsed-kind"), "procedural");
  assert.equal(fallbackTopAd.style.getPropertyValue("display"), "none");
  assert.equal(fallbackSidebarAd.getAttribute("data-cleanpage-collapsed"), "1");

  // Search, news list mentioning "рекламы", and horoscope stay completely untouched
  assert.equal(searchBlock.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(newsBlock.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(horoscopeCard.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(mainSlot.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(mainCol.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(leftCol.getAttribute("data-cleanpage-collapsed"), null);
});

test("Cosmetic integrity guard restores root attribute and <style> if page scripts remove or disable them after document_start", () => {
  const h = createHarness({ hostname: "mail.ru" });
  // Simulate document_start before <head> exists
  h.documentMock.head = null;
  h.runScript();

  const initialStyle = h.documentMock.getElementById("cleanpage-site-cosmetic-style");
  assert.ok(initialStyle);
  assert.equal(initialStyle.parentElement, h.html);

  // Page parses <head>, strips data-cleanpage-cosmetic from <html>, and removes/disables our <style>
  h.documentMock.head = h.head;
  h.html.removeAttribute("data-cleanpage-cosmetic");
  initialStyle.disabled = true;
  initialStyle.remove();

  // Attribute observer restores immediately
  h.triggerRootAttrMutation();

  assert.equal(h.html.getAttribute("data-cleanpage-cosmetic"), "on");
  const restoredStyle = h.documentMock.getElementById("cleanpage-site-cosmetic-style");
  assert.ok(restoredStyle, "Expected site style to be restored");
  assert.equal(restoredStyle.parentElement, h.head, "Expected site style to move into <head>");
  assert.equal(restoredStyle.disabled, false);
});

test("Mail.ru F5 anti-adblock obfuscation (randomized columns, 900+ decoy divs, homoglyph 'Peĸлaмa' split across divs and hidden decoy spans) collapses and stays collapsed across re-sweeps", () => {
  const h = createHarness({ hostname: "mail.ru" });

  // Build 600 empty decoy divs to exceed old 120-node scan cap
  const topDecoys = [];
  for (let i = 0; i < 600; i += 1) {
    topDecoys.push(el("div", { class: `DELouD${i}` }));
  }

  // Split homoglyph "Peĸлaмa" across 3 child divs (Latin P, e, U+0138 ĸ, a)
  const splitHomoglyphBadge = el("div", { class: "DELouWm" }, [
    el("div", { class: "DELouWm" }, ["P"]),
    el("div", { class: "DELouWm" }, ["e\u0138\u043Ba\u043C"]),
    el("div", { class: "DELouWm" }, ["a"]),
  ]);
  const topObfuscatedAd = el("div", {}, [
    el("div", { class: "DELou7P" }, [
      ...topDecoys,
      el("div", { class: "DELouWF" }, [
        el("canvas", { class: "DELouW0" }),
        el("div", { class: "DELou8g" }, [
          el("div", { class: "DELou8C" }, ["osetr30.com"]),
          splitHomoglyphBadge,
        ]),
      ]),
    ]),
  ]);

  const searchBlock = el("div", { id: "DELouDI7" }, [
    el("form", {}, [el("input", { type: "search" })]),
  ]);

  const mainSlot = el("div", { slot: "main-column" }, [
    searchBlock,
    topObfuscatedAd,
  ]);
  const obfuscatedMainCol = el("div", { class: "DELouWD ege-jecd__hz1yb2" }, [
    mainSlot,
  ]);

  // Left column with randomized class (NO .grid__lcol!), 300 decoy divs,
  // and hidden display:none decoy text inside homoglyph badge: Peĸлa<div style="display:none">eP</div>мa
  const leftDecoys = [];
  for (let i = 0; i < 300; i += 1) {
    leftDecoys.push(el("div", { class: `WQrh1D${i}` }));
  }
  const hiddenDecoySpan = el("div", { class: "WQrh1Og" }, ["eP"]);
  hiddenDecoySpan.style.setProperty("display", "none");

  const leftObfuscatedAd = el("div", { class: "widget__container ege-jecd__1xvfbnh" }, [
    el("div", { class: "WQrh1Wrap" }, [
      ...leftDecoys,
      el("div", { class: "WQrh1LN" }, [
        el("div", { class: "WQrh1OE" }, ["Pe\u0138\u043Ba", hiddenDecoySpan, "\u043Ca"]),
      ]),
      el("div", {}, ["СВОя карьера"]),
    ]),
  ]);

  const mailboxWidget = el("div", { class: "widget__container ege-jecd__1xvfbnh" }, [
    el("div", { id: "mailbox" }, [el("button", {}, ["Войти"])]),
  ]);
  const weatherWidget = el("div", { class: "widget__container ege-jecd__1xvfbnh" }, [
    el("div", {}, ["Москва +3°"]),
  ]);

  const obfuscatedLeftCol = el("div", { class: "DELouBS ege-jecd__hz1yb2" }, [
    mailboxWidget,
    leftObfuscatedAd,
    weatherWidget,
  ]);

  const grid = el("main", { id: "grid", class: "DELouQO" }, [
    el("div", { class: "DELouB0 DELou6G" }, [
      obfuscatedLeftCol,
      obfuscatedMainCol,
    ]),
  ]);

  h.body.appendChild(grid);
  h.runScript();

  assert.equal(topObfuscatedAd.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(topObfuscatedAd.getAttribute("data-cleanpage-collapsed-kind"), "procedural");
  assert.equal(leftObfuscatedAd.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(leftObfuscatedAd.getAttribute("data-cleanpage-collapsed-kind"), "procedural");

  // Re-running collapse pass (e.g. post-load sweep / DOM mutation) keeps them collapsed
  h.flushTimers();
  h.triggerMutation();
  assert.equal(topObfuscatedAd.getAttribute("data-cleanpage-collapsed"), "1");
  assert.equal(leftObfuscatedAd.getAttribute("data-cleanpage-collapsed"), "1");

  // Real widgets & search bar stay untouched
  assert.equal(searchBlock.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(mailboxWidget.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(weatherWidget.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(obfuscatedLeftCol.getAttribute("data-cleanpage-collapsed"), null);
  assert.equal(mainSlot.getAttribute("data-cleanpage-collapsed"), null);

  // Site style includes .balloon_ad-info
  const siteStyle = h.documentMock.getElementById("cleanpage-site-cosmetic-style");
  assert.ok(siteStyle.textContent.includes(".balloon_ad-info"));
});
