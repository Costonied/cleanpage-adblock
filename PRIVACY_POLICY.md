# Privacy Policy - CleanPage AdBlock

**Effective date:** December 23, 2026

CleanPage AdBlock is a privacy-first browser extension designed to block ads, trackers, and distracting page overlays locally in Google Chrome.

## 1. Data Collection

CleanPage AdBlock **does not collect, store, transmit, sell, or share** any personal data, browsing history, IP addresses, page content, or analytics telemetry.

- No remote servers are contacted by the extension.
- No analytics, crash reporting, or tracking SDKs are included.
- No remote code is downloaded or executed.

## 2. How Filtering Works Locally

All network blocking rules and cosmetic CSS rules are bundled inside the extension package and evaluated locally by Chrome's built-in `declarativeNetRequest` engine and local content scripts.

## 3. Stored Settings

Your extension preferences (enabled filter categories, trusted sites allowlist, custom blocked domains, and custom CSS selectors) are stored exclusively in Chrome's local/synced extension storage (`chrome.storage.sync`) under your browser profile so your settings stay available across your signed-in Chrome browsers. CleanPage AdBlock developers have no access to this data.

## 4. Permissions Usage

- **`declarativeNetRequest`**: Blocks network requests to known advertising, tracking, social widget, and annoyance domains locally.
- **`declarativeNetRequestFeedback`**: Reads matched rule counts for the active tab locally to display the blocked request counter in the popup.
- **`storage`**: Saves your filter toggles, allowlist, and custom rules locally in your browser.
- **`tabs`**: Reads the hostname of the currently active tab when you open the popup so you can pause or resume protection on that specific site.
- **Host permissions (`http://*/*`, `https://*/*`)**: Required to apply cosmetic filtering rules on web pages and report per-tab blocked request counts. Page content is never sent outside your browser.

## 5. Contact

If you have questions about this Privacy Policy, please contact the developer via the support contact listed on the Chrome Web Store listing page.
