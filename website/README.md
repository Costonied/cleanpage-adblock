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

## Deployment Instructions (for hosting / deploy agent)

Serve the contents of this `website/` directory directly as static files (Nginx, Caddy, Cloudflare Pages, S3/CDN, or GitHub Pages).

- Document root: `website/`
- Index file: `index.html`
- Custom 404 page: `404.html`
- HTTPS enabled on `cleanpage.isavin.dev`
- Includes `favicon.ico`, `site.webmanifest`, `robots.txt`, `sitemap.xml`, `.well-known/security.txt`, `humans.txt`, Open Graph/Twitter cards, JSON-LD, and `_headers` (for Cloudflare Pages/Netlify; mirror the same CSP and security headers in Nginx/Caddy if self-hosted).
- No server-side runtime or environment variables required.

## Post-Publication Placeholders

1. **Chrome Web Store URL** in `scripts/build-website.mjs` (`Add to Chrome` button currently links to `https://chromewebstore.google.com/` - replace with the published item URL once approved and run `npm run build:website`).
2. **Support Email** is set to `isavin.dev@gmail.com`.
