(() => {
  const ROUTE_META = {
    overview: {
      path: "index.html",
      title: "CleanPage AdBlock - Chrome Manifest V3 Ad Blocker",
    },
    privacy: {
      path: "privacy.html",
      title: "Privacy Policy - CleanPage AdBlock",
    },
    support: {
      path: "support.html",
      title: "Support - CleanPage AdBlock",
    },
    terms: {
      path: "terms.html",
      title: "Terms of Use - CleanPage AdBlock",
    },
  };

  const views = Array.from(document.querySelectorAll("section[data-view]"));
  if (views.length === 0) {
    return;
  }

  const routeLinks = Array.from(document.querySelectorAll("a[data-route]"));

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
