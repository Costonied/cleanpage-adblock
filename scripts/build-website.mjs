import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const EXT_DIR = path.join(ROOT_DIR, "extension");
const WEBSITE_DIR = path.resolve(__dirname, "../docs");

export function loadExtensionMetadata() {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, "manifest.json"), "utf8")
  );
  const rulesets = manifest.declarative_net_request?.rule_resources || [];
  const counts = {};
  let totalRules = 0;

  for (const rs of rulesets) {
    const rulesPath = path.join(EXT_DIR, rs.path);
    const rules = JSON.parse(fs.readFileSync(rulesPath, "utf8"));
    counts[rs.id] = Array.isArray(rules) ? rules.length : 0;
    totalRules += counts[rs.id];
  }

  return {
    version: manifest.version,
    minChromeVersion: manifest.minimum_chrome_version || "114",
    counts,
    totalRules,
  };
}

const ROUTES = [
  {
    id: "overview",
    file: "index.html",
    canonical: "https://cleanpage.isavin.dev/",
    label: "Overview",
    title: "CleanPage AdBlock - Chrome Manifest V3 Ad Blocker",
    description:
      "Lightweight, 100% local ad and tracker blocker for Google Chrome built natively on Manifest V3 declarativeNetRequest.",
  },
  {
    id: "privacy",
    file: "privacy.html",
    canonical: "https://cleanpage.isavin.dev/privacy.html",
    label: "Privacy Policy",
    title: "Privacy Policy - CleanPage AdBlock",
    description:
      "Privacy Policy for CleanPage AdBlock Chrome extension. 100% local filtering with zero data collection, zero analytics, and zero remote code.",
  },
  {
    id: "support",
    file: "support.html",
    canonical: "https://cleanpage.isavin.dev/support.html",
    label: "Support",
    title: "Support - CleanPage AdBlock",
    description:
      "Help, troubleshooting, and developer contact for CleanPage AdBlock Chrome extension.",
  },
  {
    id: "terms",
    file: "terms.html",
    canonical: "https://cleanpage.isavin.dev/terms.html",
    label: "Terms",
    title: "Terms of Use - CleanPage AdBlock",
    description: "Terms of Use for CleanPage AdBlock Chrome extension.",
  },
];

function renderHeader(activeRouteId, meta) {
  const navLinks = ROUTES.map((route) => {
    const current = route.id === activeRouteId ? ' aria-current="page"' : "";
    return `<a href="${route.file}" data-route="${route.id}" class="cp-nav-link"${current}>${route.label}</a>`;
  }).join("\n          ");

  return `<header class="cp-header">
      <div class="cp-shell cp-header-inner">
        <a href="index.html" data-route="overview" class="cp-brand">
          <img src="assets/logo-128.png" width="24" height="24" alt="" />
          <span>CleanPage AdBlock</span>
          <span class="Label Label--secondary">v${meta.version}</span>
        </a>
        <nav class="cp-nav" aria-label="Primary">
          ${navLinks}
        </nav>
      </div>
    </header>`;
}

function renderSubhead() {
  return `<div class="Subhead">
        <h1 class="Subhead-heading">CleanPage AdBlock for Google Chrome</h1>
        <div class="Subhead-actions">
          <a
            href="https://chromewebstore.google.com/detail/joddhdppmoehkliekeoehkgkmellgeei"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-primary"
          >
            Add to Chrome
          </a>
          <a
            href="https://github.com/Costonied/cleanpage-adblock"
            target="_blank"
            rel="noopener noreferrer"
            class="btn"
          >
            View on GitHub
          </a>
        </div>
        <div class="Subhead-description">
          Lightweight, 100% local ad and tracker blocker built natively on Chrome Manifest V3
          <code>declarativeNetRequest</code>. Zero telemetry, zero external servers, zero remote code.
        </div>
      </div>`;
}

function renderSidebar(activeRouteId, meta) {
  const docLink = (id, file, label) => {
    const current = id === activeRouteId ? ' aria-current="page"' : "";
    return `<li class="Box-row"><a href="${file}" data-route="${id}" class="cp-sidebar-link"${current}>${label}</a></li>`;
  };

  return `<aside aria-label="Package summary and links">
          <div class="Box mb-4">
            <div class="Box-header">
              <h2 class="Box-title">Package Details</h2>
            </div>
            <div class="Box-body f5">
              <div class="d-flex flex-justify-between mb-2">
                <span class="color-fg-muted">Version</span>
                <code>${meta.version}</code>
              </div>
              <div class="d-flex flex-justify-between mb-2">
                <span class="color-fg-muted">Manifest</span>
                <code>V3</code>
              </div>
              <div class="d-flex flex-justify-between mb-2">
                <span class="color-fg-muted">Chrome</span>
                <span>${meta.minChromeVersion}+</span>
              </div>
              <div class="d-flex flex-justify-between mb-2">
                <span class="color-fg-muted">Static rules</span>
                <code>${meta.totalRules}</code>
              </div>
              <div class="d-flex flex-justify-between mb-2">
                <span class="color-fg-muted">Languages</span>
                <span>EN, RU</span>
              </div>
              <div class="d-flex flex-justify-between">
                <span class="color-fg-muted">License</span>
                <span>MIT</span>
              </div>
            </div>
          </div>

          <div class="Box mb-4">
            <div class="Box-header">
              <h2 class="Box-title">Key Capabilities</h2>
            </div>
            <ul>
              <li class="Box-row f5 color-fg-muted">
                <strong class="color-fg-default d-block">Cosmetic filtering</strong>
                Collapses leftover ad placeholders and cookie banners locally.
              </li>
              <li class="Box-row f5 color-fg-muted">
                <strong class="color-fg-default d-block">Per-site allowlist</strong>
                Priority-100 allow rules pause blocking on trusted sites immediately.
              </li>
              <li class="Box-row f5 color-fg-muted">
                <strong class="color-fg-default d-block">Custom rules &amp; JSON backup</strong>
                Add custom domains and CSS selectors, export or import JSON anytime.
              </li>
            </ul>
          </div>

          <div class="Box">
            <div class="Box-header">
              <h2 class="Box-title">Documentation</h2>
            </div>
            <ul>
              ${docLink("overview", "index.html", "Overview")}
              ${docLink("privacy", "privacy.html", "Privacy Policy")}
              ${docLink("support", "support.html", "Support & Troubleshooting")}
              ${docLink("terms", "terms.html", "Terms of Use")}
              <li class="Box-row">
                <a
                  href="https://github.com/Costonied/cleanpage-adblock"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="cp-sidebar-link"
                >GitHub Repository</a>
              </li>
              <li class="Box-row">
                <a href="mailto:isavin.dev@gmail.com" class="cp-sidebar-link">isavin.dev@gmail.com</a>
              </li>
            </ul>
          </div>
        </aside>`;
}

function renderOverviewView(isActive, meta) {
  return `<section class="cp-view" data-view="overview"${isActive ? "" : " hidden"}>
          <div class="flash mb-4">
            <strong>Privacy guarantee:</strong> CleanPage AdBlock never reads, logs, transmits, or sells
            browsing history or page contents. All filter lists are statically bundled inside the extension package.
          </div>

          <div class="Box mb-4">
            <div class="Box-header d-flex flex-items-center flex-justify-between">
              <h2 class="Box-title">Bundled Filter Lists (${meta.totalRules} static rules)</h2>
              <span class="Label Label--success">Manifest V3 DNR</span>
            </div>
            <ul>
              <li class="Box-row d-flex flex-items-center flex-justify-between">
                <div>
                  <div class="text-semibold">
                    <code>rules/ads.json</code>
                    <span class="Label Label--success ml-2">Enabled by default</span>
                  </div>
                  <div class="f6 color-fg-muted mt-1">
                    Advertising networks, display banners, pop-unders, and video ad servers.
                  </div>
                </div>
                <span class="Counter ml-3">${meta.counts.ads}</span>
              </li>
              <li class="Box-row d-flex flex-items-center flex-justify-between">
                <div>
                  <div class="text-semibold">
                    <code>rules/trackers.json</code>
                    <span class="Label Label--success ml-2">Enabled by default</span>
                  </div>
                  <div class="f6 color-fg-muted mt-1">
                    Analytics counters, session replay scripts, and third-party tracking pixels.
                  </div>
                </div>
                <span class="Counter ml-3">${meta.counts.trackers}</span>
              </li>
              <li class="Box-row d-flex flex-items-center flex-justify-between">
                <div>
                  <div class="text-semibold">
                    <code>rules/annoyances.json</code>
                    <span class="Label Label--success ml-2">Enabled by default</span>
                  </div>
                  <div class="f6 color-fg-muted mt-1">
                    Cookie consent managers, push notification prompts, and promotional overlays.
                  </div>
                </div>
                <span class="Counter ml-3">${meta.counts.annoyances}</span>
              </li>
              <li class="Box-row d-flex flex-items-center flex-justify-between">
                <div>
                  <div class="text-semibold">
                    <code>rules/social.json</code>
                    <span class="Label Label--secondary ml-2">Optional</span>
                  </div>
                  <div class="f6 color-fg-muted mt-1">
                    Third-party social share widgets and cross-site social tracking pixels.
                  </div>
                </div>
                <span class="Counter ml-3">${meta.counts.social}</span>
              </li>
            </ul>
          </div>

          <div class="Box mb-4">
            <div class="Box-header">
              <h2 class="Box-title">Interface Preview</h2>
            </div>
            <div class="Box-body">
              <div class="cp-shot-grid">
                <div>
                  <img
                    src="assets/screenshot-popup.png"
                    width="1280"
                    height="800"
                    alt="CleanPage AdBlock popup"
                    class="cp-shot mb-2"
                    loading="eager"
                  />
                  <div class="f6 color-fg-muted">
                    <strong>Toolbar popup:</strong> live per-tab counters, one-click allowlist pause, and category switches.
                  </div>
                </div>
                <div>
                  <img
                    src="assets/screenshot-options.png"
                    width="1280"
                    height="800"
                    alt="CleanPage AdBlock settings page"
                    class="cp-shot mb-2"
                    loading="eager"
                  />
                  <div class="f6 color-fg-muted">
                    <strong>Settings page:</strong> allowlist, custom blocked domains, custom CSS selectors, and JSON backup.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="Box">
            <div class="Box-header">
              <h2 class="Box-title">Permissions Breakdown</h2>
            </div>
            <div class="overflow-auto">
              <table class="cp-perm-table">
                <thead>
                  <tr>
                    <th>Permission</th>
                    <th>Usage</th>
                    <th>External data</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>declarativeNetRequest</code></td>
                    <td class="color-fg-muted">
                      Executes static filter lists and dynamic allowlist / custom domain rules inside Chrome.
                    </td>
                    <td><span class="Label Label--secondary">None</span></td>
                  </tr>
                  <tr>
                    <td><code>declarativeNetRequestFeedback</code></td>
                    <td class="color-fg-muted">
                      Calls <code>getMatchedRules()</code> locally for the active tab to render the popup counter.
                    </td>
                    <td><span class="Label Label--secondary">None</span></td>
                  </tr>
                  <tr>
                    <td><code>storage</code></td>
                    <td class="color-fg-muted">
                      Persists preferences, allowlist, custom domains, and CSS selectors in <code>chrome.storage.sync</code>.
                    </td>
                    <td><span class="Label Label--secondary">None</span></td>
                  </tr>
                  <tr>
                    <td><code>tabs</code></td>
                    <td class="color-fg-muted">
                      Reads the active tab's hostname when opening the popup to pause or resume protection per site.
                    </td>
                    <td><span class="Label Label--secondary">None</span></td>
                  </tr>
                  <tr>
                    <td><code>http(s)://*/*</code></td>
                    <td class="color-fg-muted">
                      Applies local cosmetic hiding CSS at <code>document_start</code> and enables per-tab matched counts.
                    </td>
                    <td><span class="Label Label--secondary">None</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>`;
}

function renderPrivacyView(isActive) {
  return `<section class="cp-view" data-view="privacy"${isActive ? "" : " hidden"}>
          <div class="Box">
            <div class="Box-header d-flex flex-justify-between flex-items-center">
              <span class="Box-title">PRIVACY_POLICY.md</span>
              <span class="f6 color-fg-muted">Effective December 23, 2026</span>
            </div>
            <div class="Box-body p-4 markdown-body">
              <h1>Privacy Policy</h1>

              <div class="flash mb-4">
                <strong>Summary:</strong> CleanPage AdBlock collects zero personal data, browsing history, or telemetry.
                All filtering runs 100% locally in your Chrome browser.
              </div>

              <h2>1. Information We Do Not Collect</h2>
              <p>CleanPage AdBlock does <strong>not</strong> collect, store on external servers, transmit, or sell:</p>
              <ul>
                <li>Browsing history, visited URLs, or search queries</li>
                <li>Web page content, form inputs, or cookies</li>
                <li>IP addresses, personal identifiers, or device fingerprints</li>
                <li>Analytics telemetry, crash logs, or advertising data</li>
              </ul>
              <p>No remote code is loaded and zero external servers are contacted by the extension.</p>

              <h2>2. Local Rule Evaluation</h2>
              <p>
                All filter lists (ads, trackers, social widgets, annoyances) and cosmetic CSS rules are statically bundled
                in the extension package and evaluated locally via Chrome's <code>declarativeNetRequest</code> engine and
                local content scripts.
              </p>

              <h2>3. Locally Stored Settings</h2>
              <p>
                Your preferences (filter categories, global toggle, badge counter, allowlist, custom blocked domains, and
                custom CSS selectors) are stored exclusively in <code>chrome.storage.sync</code> within your Chrome profile.
                The developer has no access to this storage.
              </p>

              <h2>4. Browser Permissions</h2>
              <ul>
                <li><code>declarativeNetRequest</code> - Blocks ad, tracker, social, and annoyance requests locally.</li>
                <li><code>declarativeNetRequestFeedback</code> - Reads active-tab matched rule counts locally for the popup counter.</li>
                <li><code>storage</code> - Saves your extension configuration locally in Chrome.</li>
                <li><code>tabs</code> - Reads the active tab hostname when opening the popup to toggle site allowlist status.</li>
                <li><code>http://*/*</code> &amp; <code>https://*/*</code> - Applies local cosmetic hiding styles and enables per-tab counts.</li>
              </ul>

              <h2>5. Chrome Web Store User Data Policy</h2>
              <p>
                CleanPage AdBlock complies fully with the Chrome Web Store User Data Policy, including Limited Use requirements.
                No user data is collected, transferred, or used for advertising or profiling.
              </p>

              <h2>6. Website Privacy</h2>
              <p>
                This static website (<code>cleanpage.isavin.dev</code>) uses no tracking cookies and loads no third-party
                analytics or advertising scripts.
              </p>

              <h2>7. Contact</h2>
              <p>
                For privacy questions, contact <a href="mailto:isavin.dev@gmail.com">isavin.dev@gmail.com</a> or visit
                <a href="support.html" data-route="support">Support</a>.
              </p>
            </div>
          </div>
        </section>`;
}

function renderSupportView(isActive) {
  return `<section class="cp-view" data-view="support"${isActive ? "" : " hidden"}>
          <div class="Box">
            <div class="Box-header">
              <span class="Box-title">SUPPORT.md</span>
            </div>
            <div class="Box-body p-4 markdown-body">
              <h1>Support &amp; Troubleshooting</h1>

              <h2>1. Website not working as expected</h2>
              <ol>
                <li>Click the <strong>CleanPage AdBlock</strong> icon in the Chrome toolbar.</li>
                <li>Click <strong>Pause on this site</strong> to add the domain to your allowlist.</li>
                <li>Click <strong>Reload</strong> to refresh the page.</li>
              </ol>
              <p>
                Alternatively, keep <strong>Ads &amp; Banners</strong> active and disable only
                <strong>Cookie Banners &amp; Annoyances</strong> or <strong>Trackers &amp; Analytics</strong> in the popup.
              </p>

              <h2>2. Custom blocked domains and CSS selectors</h2>
              <p>Open <strong>Settings &amp; custom filters</strong> from the popup:</p>
              <ul>
                <li>Add domains such as <code>ads.example.com</code> under <strong>Custom Blocked Domains</strong>.</li>
                <li>Add one CSS selector per line (for example, <code>.promo-banner</code>) under <strong>Custom CSS Selectors</strong>.</li>
              </ul>

              <h2>3. Backup, import, and reset</h2>
              <p>
                Use <strong>Export JSON</strong> and <strong>Import JSON</strong> in Settings to back up or transfer rules,
                or click <strong>Reset to defaults</strong> to restore default categories.
              </p>

              <h2>4. Contact developer</h2>
              <div class="flash">
                Open an issue on
                <a
                  href="https://github.com/Costonied/cleanpage-adblock/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                >GitHub Issues</a>
                or email <a href="mailto:isavin.dev@gmail.com">isavin.dev@gmail.com</a> with the affected website
                domain, your Chrome version, and your enabled filter categories.
              </div>
            </div>
          </div>
        </section>`;
}

function renderTermsView(isActive) {
  return `<section class="cp-view" data-view="terms"${isActive ? "" : " hidden"}>
          <div class="Box">
            <div class="Box-header d-flex flex-justify-between flex-items-center">
              <span class="Box-title">TERMS.md</span>
              <span class="f6 color-fg-muted">Effective December 23, 2026</span>
            </div>
            <div class="Box-body p-4 markdown-body">
              <h1>Terms of Use</h1>

              <h2>1. Acceptance</h2>
              <p>By installing or using CleanPage AdBlock or visiting this website, you agree to these Terms of Use.</p>

              <h2>2. License</h2>
              <p>CleanPage AdBlock is provided free of charge under the MIT License for personal and commercial browsing.</p>

              <h2>3. Filtering &amp; Third-Party Websites</h2>
              <ul>
                <li>Third-party websites change frequently; no guarantee is made that every advertisement or tracker on every website will be blocked.</li>
                <li>You may pause blocking on any site via the allowlist if a page depends on filtered scripts.</li>
                <li>You are responsible for custom blocked domains and CSS selectors that you add.</li>
              </ul>

              <h2>4. Warranty &amp; Liability</h2>
              <p>
                The extension and website are provided "as is", without warranty of any kind. To the maximum extent
                permitted by law, the developer is not liable for indirect, incidental, or consequential damages.
              </p>

              <h2>5. Privacy</h2>
              <p>
                Your use of CleanPage AdBlock is also governed by our
                <a href="privacy.html" data-route="privacy">Privacy Policy</a>.
              </p>

              <h2>6. Contact</h2>
              <p>Questions may be sent to <a href="mailto:isavin.dev@gmail.com">isavin.dev@gmail.com</a>.</p>
            </div>
          </div>
        </section>`;
}

function renderFooter() {
  return `<footer class="cp-footer">
      <div class="cp-shell cp-footer-inner">
        <span>CleanPage AdBlock - cleanpage.isavin.dev</span>
        <div class="cp-footer-links">
          <a href="index.html" data-route="overview">Overview</a>
          <a href="privacy.html" data-route="privacy">Privacy Policy</a>
          <a href="support.html" data-route="support">Support</a>
          <a href="terms.html" data-route="terms">Terms of Use</a>
          <a
            href="https://github.com/Costonied/cleanpage-adblock"
            target="_blank"
            rel="noopener noreferrer"
          >GitHub</a>
        </div>
      </div>
    </footer>`;
}

function renderCommonHeadIcons() {
  return `<link rel="icon" href="favicon.ico" sizes="any" />
    <link rel="icon" type="image/svg+xml" href="assets/favicon.svg" />
    <link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16x16.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png" />
    <link rel="manifest" href="site.webmanifest" />
    <link rel="preload" href="vendor/primer.css" as="style" />
    <link rel="stylesheet" href="vendor/primer.css" />
    <link rel="stylesheet" href="custom.css" />`;
}

function renderSecurityMeta() {
  return `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />`;
}

function renderStructuredData(meta) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "CleanPage AdBlock",
    applicationCategory: "BrowserApplication",
    operatingSystem: "Chrome",
    softwareVersion: meta.version,
    url: "https://cleanpage.isavin.dev/",
    sameAs: "https://github.com/Costonied/cleanpage-adblock",
    description:
      "Lightweight, 100% local ad and tracker blocker for Google Chrome built natively on Manifest V3 declarativeNetRequest.",
    license: "https://opensource.org/licenses/MIT",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: "CleanPage AdBlock Developer",
      email: "mailto:isavin.dev@gmail.com",
    },
  };
  return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

function renderPage(route, meta) {
  const jsonLd = route.id === "overview" ? `\n    ${renderStructuredData(meta)}` : "";
  return `<!DOCTYPE html>
<html lang="en" data-color-mode="dark" data-dark-theme="dark_dimmed">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#1c2128" />
    <meta name="robots" content="index, follow" />
    ${renderSecurityMeta()}
    <title>${route.title}</title>
    <meta name="description" content="${route.description}" />
    <link rel="canonical" href="${route.canonical}" />
    <meta property="og:site_name" content="CleanPage AdBlock" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${route.title}" />
    <meta property="og:description" content="${route.description}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${route.canonical}" />
    <meta property="og:image" content="https://cleanpage.isavin.dev/assets/og-cover.png" />
    <meta property="og:image:width" content="1400" />
    <meta property="og:image:height" content="560" />
    <meta property="og:image:alt" content="CleanPage AdBlock Chrome extension preview" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${route.title}" />
    <meta name="twitter:description" content="${route.description}" />
    <meta name="twitter:image" content="https://cleanpage.isavin.dev/assets/og-cover.png" />
    ${renderCommonHeadIcons()}${jsonLd}
  </head>
  <body class="color-bg-default color-fg-default">
    <a class="cp-skip-link" href="#main-content">Skip to main content</a>
    ${renderHeader(route.id, meta)}

    <main id="main-content" class="cp-shell cp-main">
      ${renderSubhead()}

      <div class="cp-layout">
        <div>
          ${renderOverviewView(route.id === "overview", meta)}
          ${renderPrivacyView(route.id === "privacy")}
          ${renderSupportView(route.id === "support")}
          ${renderTermsView(route.id === "terms")}
        </div>

        ${renderSidebar(route.id, meta)}
      </div>
    </main>

    ${renderFooter()}
    <script src="app.js" defer></script>
  </body>
</html>
`;
}

function renderNotFoundPage(meta) {
  return `<!DOCTYPE html>
<html lang="en" data-color-mode="dark" data-dark-theme="dark_dimmed">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#1c2128" />
    <meta name="robots" content="noindex, nofollow" />
    ${renderSecurityMeta()}
    <title>404 - CleanPage AdBlock</title>
    ${renderCommonHeadIcons()}
  </head>
  <body class="color-bg-default color-fg-default">
    <a class="cp-skip-link" href="#main-content">Skip to main content</a>
    ${renderHeader("", meta)}

    <main id="main-content" class="cp-shell cp-main">
      <div class="Box p-5 text-center">
        <h1 class="f2 color-fg-default mb-2">404 - Page not found</h1>
        <p class="color-fg-muted mb-4">The page you requested does not exist on cleanpage.isavin.dev.</p>
        <a href="index.html" class="btn btn-primary">Return to Overview</a>
      </div>
    </main>

    ${renderFooter()}
  </body>
</html>
`;
}

export function buildWebsite() {
  const meta = loadExtensionMetadata();
  for (const route of ROUTES) {
    fs.writeFileSync(path.join(WEBSITE_DIR, route.file), renderPage(route, meta), "utf8");
  }
  fs.writeFileSync(path.join(WEBSITE_DIR, "404.html"), renderNotFoundPage(meta), "utf8");
  return ROUTES.length + 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const count = buildWebsite();
  console.log(`Built ${count} static GitHub Primer pages into docs/`);
}
