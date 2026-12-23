# CleanPage AdBlock - Static Website (GitHub Primer Dark Dimmed)

Self-contained static website built on official `@primer/css` (`dark_dimmed` theme) with shared layout components and instant zero-latency client-side view switching.

- Every page (`index.html`, `privacy.html`, `support.html`, `terms.html`) is a real static HTML entry point that works directly with or without JavaScript (for SEO and Chrome Web Store review).
- All four views are preloaded in the DOM and switched instantly by `app.js` using the History API without full page reloads or layout width shifts (`scrollbar-gutter: stable` + shared `1012px` shell).
- Source components live in `scripts/build-website.mjs`; regenerate with `npm run build:website`.

## Recommended Domain

- **Domain:** `https://cleanpage.isavin.dev`
- **Homepage URL (for CWS):** `https://cleanpage.isavin.dev/`
- **Privacy Policy URL (for CWS):** `https://cleanpage.isavin.dev/privacy.html`
- **Support URL (for CWS):** `https://cleanpage.isavin.dev/support.html`
- **Terms of Use:** `https://cleanpage.isavin.dev/terms.html`

## GitHub Pages

- In **Settings → Pages**, the publishing source is **Deploy from a branch**, `main`, `/docs`.
- GitHub publishes checked-in files on pushes to `main`. After editing the templates, run `npm run build:website` and commit the regenerated HTML along with the source changes. No custom Actions workflow or server-side runtime is needed.
- `CNAME` binds `cleanpage.isavin.dev`; its DNS CNAME points directly to `costonied.github.io`. Keep **Enforce HTTPS** enabled.
- `.nojekyll` serves the static files as-is, including `.well-known/security.txt`. GitHub Pages does not apply custom HTTP security headers from the former reverse proxy.

## Post-Publication Placeholders

1. **Chrome Web Store URL** in `scripts/build-website.mjs` (`Add to Chrome` button currently links to `https://chromewebstore.google.com/` - replace with the published item URL once approved and run `npm run build:website`).
2. **Support Email** is set to `isavin.dev@gmail.com`.
