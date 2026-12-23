# CleanPage AdBlock - Static Website

Self-contained static website (pure HTML + CSS + local PNG/SVG assets, zero build step, zero external CDNs or trackers).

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
- No server-side runtime, environment variables, or build commands required.

## Post-Publication Placeholders to Update

1. **Chrome Web Store URL** in `website/index.html` (`Get CleanPage for Chrome` button currently links to `https://chromewebstore.google.com/` - replace with the published item URL once approved).
2. **Support Email** in `website/privacy.html`, `website/support.html`, and `website/terms.html` (currently set to `support@isavin.dev` - replace if you prefer another mailbox).
3. If you choose a different subdomain than `cleanpage.isavin.dev`, update the canonical URLs in `website/index.html`, `website/privacy.html`, `website/robots.txt`, and `website/sitemap.xml`.
