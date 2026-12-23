(() => {
  const ROUTE_META = {
    overview: {
      path: "index.html",
      canonical: "https://cleanpage.isavin.dev/",
      title: "CleanPage AdBlock - Chrome Manifest V3 Ad Blocker",
      description:
        "Lightweight, 100% local ad and tracker blocker for Google Chrome built natively on Manifest V3 declarativeNetRequest.",
    },
    privacy: {
      path: "privacy.html",
      canonical: "https://cleanpage.isavin.dev/privacy.html",
      title: "Privacy Policy - CleanPage AdBlock",
      description:
        "Privacy Policy for CleanPage AdBlock Chrome extension. 100% local filtering with zero data collection, zero analytics, and zero remote code.",
    },
    support: {
      path: "support.html",
      canonical: "https://cleanpage.isavin.dev/support.html",
      title: "Support - CleanPage AdBlock",
      description:
        "Help, troubleshooting, and developer contact for CleanPage AdBlock Chrome extension.",
    },
    terms: {
      path: "terms.html",
      canonical: "https://cleanpage.isavin.dev/terms.html",
      title: "Terms of Use - CleanPage AdBlock",
      description: "Terms of Use for CleanPage AdBlock Chrome extension.",
    },
  };

  const views = Array.from(document.querySelectorAll("section[data-view]"));
  if (views.length === 0) {
    return;
  }

  const routeLinks = Array.from(document.querySelectorAll("a[data-route]"));
  const metaDesc = document.querySelector('meta[name="description"]');
  const linkCanonical = document.querySelector('link[rel="canonical"]');

  function resolveRouteFromHref(href) {
    if (!href) return null;
    const clean = href.split("#", 1)[0].split("?", 1)[0];
    if (clean === "" || clean === "/" || clean.endsWith("/index.html") || clean === "index.html") {
      return "overview";
    }
    if (clean.endsWith("privacy.html")) return "privacy";
    if (clean.endsWith("support.html")) return "support";
    if (clean.endsWith("terms.html")) return "terms";
    return null;
  }

  function activateView(route, { push = false } = {}) {
    const meta = ROUTE_META[route];
    if (!meta) return false;

    for (const section of views) {
      section.hidden = section.dataset.view !== route;
    }

    for (const link of routeLinks) {
      if (link.dataset.route === route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    document.title = meta.title;
    if (metaDesc) {
      metaDesc.setAttribute("content", meta.description);
    }
    if (linkCanonical) {
      linkCanonical.setAttribute("href", meta.canonical);
    }

    if (push) {
      try {
        const nextUrl =
          window.location.protocol === "file:"
            ? meta.path
            : route === "overview"
              ? "/"
              : `/${meta.path}`;
        window.history.pushState({ route }, "", nextUrl);
      } catch {
        // Ignore History API restrictions on opaque origins
      }
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }

    return true;
  }

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const link = event.target.closest("a[data-route]");
    if (!link) return;

    const route = link.dataset.route;
    if (!ROUTE_META[route]) return;

    event.preventDefault();
    activateView(route, { push: true });
  });

  window.addEventListener("popstate", (event) => {
    const route =
      event.state?.route || resolveRouteFromHref(window.location.pathname) || "overview";
    activateView(route, { push: false });
  });
})();
