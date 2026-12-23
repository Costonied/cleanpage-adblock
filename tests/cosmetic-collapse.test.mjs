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
    this._textContent = null;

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
}

function matchesSimpleSelector(el, rawPart) {
  let part = rawPart.trim();
  if (!part) return false;

  // Handle :has(> ...)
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
  let observerDisconnected = false;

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
      observerCallback = cb;
      observerDisconnected = false;
    }
    observe() {
      observerDisconnected = false;
    }
    disconnect() {
      observerDisconnected = true;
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
    triggerMutation,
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
