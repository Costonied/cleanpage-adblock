import assert from "node:assert/strict";
import test from "node:test";
import {
  extractHttpDomain,
  isDomainInList,
  normalizeDomain,
  sanitizeDomainList,
  sanitizeSelectorList,
} from "../extension/src/shared/domain.js";

test("normalizeDomain cleans URLs, wildcards, ports, and www prefix", () => {
  assert.equal(normalizeDomain("https://WWW.Example.COM/path?a=1"), "example.com");
  assert.equal(normalizeDomain("*.sub.example.org:8080/test"), "sub.example.org");
  assert.equal(normalizeDomain("  example.ru  "), "example.ru");
  assert.equal(normalizeDomain("not a domain"), null);
  assert.equal(normalizeDomain("localhost"), null);
  assert.equal(normalizeDomain(""), null);
});

test("extractHttpDomain accepts only http/https URLs", () => {
  assert.equal(extractHttpDomain("https://news.ycombinator.com/item?id=1"), "news.ycombinator.com");
  assert.equal(extractHttpDomain("http://www.example.com"), "example.com");
  assert.equal(extractHttpDomain("chrome://extensions"), null);
  assert.equal(extractHttpDomain("chrome-extension://abcdef/popup.html"), null);
  assert.equal(extractHttpDomain("about:blank"), null);
});

test("isDomainInList matches exact domains and subdomains", () => {
  const list = ["example.com", "trusted.org"];
  assert.equal(isDomainInList("example.com", list), true);
  assert.equal(isDomainInList("www.example.com", list), true);
  assert.equal(isDomainInList("blog.example.com", list), true);
  assert.equal(isDomainInList("notexample.com", list), false);
  assert.equal(isDomainInList("other.net", list), false);
});

test("sanitizeDomainList deduplicates, sorts, and drops invalid values", () => {
  const result = sanitizeDomainList([
    "https://www.b.com/page",
    "a.com",
    "B.COM",
    "invalid",
    "c.org",
  ]);
  assert.deepEqual(result, ["a.com", "b.com", "c.org"]);
});

test("sanitizeSelectorList blocks unsafe CSS injection tokens", () => {
  const result = sanitizeSelectorList([
    ".ad-banner",
    "#promo-box",
    ".bad { color: red }",
    "@import url(evil)",
    "/* comment */ .x",
    ".ad-banner",
  ]);
  assert.deepEqual(result, [".ad-banner", "#promo-box"]);
});
