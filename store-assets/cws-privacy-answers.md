# Chrome Web Store - Privacy Practices (готовые ответы для формы)

Скопируйте эти тексты прямо в соответствующие поля на вкладке **Privacy** в Chrome Web Store Developer Dashboard.

---

## Single purpose description
Blocks unwanted advertisements, web trackers, social tracking widgets, and intrusive cookie consent overlays locally in the browser, with per-site allowlist and user-defined custom filter controls.

---

## Permission justifications

### `declarativeNetRequest`
Used to block network requests to advertising, tracking, social widget, and annoyance domains natively inside Chrome using bundled static rulesets and user-configured dynamic rules (allowlist and custom blocked domains).

### `declarativeNetRequestFeedback`
Used strictly locally via `chrome.declarativeNetRequest.getMatchedRules({ tabId })` to display the accurate count of blocked network requests for the currently active tab in the extension popup. No matched URLs or rule telemetry are stored or transmitted.

### `storage`
Used with `chrome.storage.sync` to persist user preferences locally in their Chrome profile: enabled filter categories, global pause state, trusted site allowlist, custom blocked domains, and custom CSS selectors.

### `tabs`
Used only when the user opens the extension popup to read the active tab's URL hostname (so the user can pause/resume protection on the current site) and to reload the active tab if the user clicks the "Reload" button after changing filter settings.

### Host permissions (`http://*/*`, `https://*/*`)
Required for two core features of an ad blocker: (1) injecting a local cosmetic stylesheet/script to hide leftover ad containers and cookie banners on visited websites unless the site is on the user's allowlist, and (2) enabling Chrome's `declarativeNetRequest.getMatchedRules()` to report blocked request counts for the active tab. Page content is never collected or sent outside the browser.

---

## Remote code
- **Are you using remote code?** -> **No, I am not using remote code.**
- All JavaScript, CSS, and JSON filter lists are statically bundled in the extension package.

---

## Data usage disclosures
- Не отмечайте ни один пункт сбора данных (CleanPage AdBlock **не собирает** никаких пользовательских данных).
- Подтвердите все 3 обязательные декларации (Limited Use policy compliance):
  1. I do not sell or transfer user data to third parties, outside of the approved use cases.
  2. I do not use or transfer user data for purposes that are unrelated to the item's single purpose.
  3. I do not use or transfer user data to determine creditworthiness or for lending purposes.

---

## Privacy Policy URL
Chrome Web Store **обязательно требует публичный URL** политики конфиденциальности, так как расширение использует `host_permissions`.

Готовый статический сайт расширения лежит в папке `website/` (на английском языке, со всеми документами для CWS):
- **Homepage URL:** `https://cleanpage.isavin.dev/`
- **Privacy Policy URL:** `https://cleanpage.isavin.dev/privacy.html`
- **Support URL:** `https://cleanpage.isavin.dev/support.html`
- **Terms of Use:** `https://cleanpage.isavin.dev/terms.html`
