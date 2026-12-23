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

Готовая HTML-страница лежит в `docs/privacy-policy.html` (и Markdown в `PRIVACY_POLICY.md`).
Поскольку репозиторий приватный, самый быстрый способ получить постоянную публичную ссылку (бесплатно за 1 минуту):
1. Создать публичный GitHub Gist с текстом `PRIVACY_POLICY.md`, или
2. Создать отдельный мини-репозиторий с включённым GitHub Pages для `docs/privacy-policy.html` (или положить на свой сайт, например `https://your-domain.example/cleanpage-privacy.html`).
