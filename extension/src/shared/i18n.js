/**
 * Applies chrome.i18n translations to elements with data-i18n attributes.
 */
export function t(key, fallback = "") {
  if (typeof chrome !== "undefined" && chrome.i18n?.getMessage) {
    const msg = chrome.i18n.getMessage(key);
    if (msg) {
      return msg;
    }
  }
  return fallback || key;
}

export function applyI18n(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    const msg = t(key);
    if (msg && msg !== key) {
      el.textContent = msg;
    }
  }

  for (const el of root.querySelectorAll("[data-i18n-placeholder]")) {
    const key = el.getAttribute("data-i18n-placeholder");
    const msg = t(key);
    if (msg && msg !== key) {
      el.setAttribute("placeholder", msg);
    }
  }

  for (const el of root.querySelectorAll("[data-i18n-title]")) {
    const key = el.getAttribute("data-i18n-title");
    const msg = t(key);
    if (msg && msg !== key) {
      el.setAttribute("title", msg);
    }
  }
}
