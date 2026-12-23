const DOMAIN_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * Normalizes a domain or URL input into a clean lowercase ASCII hostname.
 * Returns null if invalid.
 */
export function normalizeDomain(input) {
  if (typeof input !== "string") {
    return null;
  }

  let raw = input.trim().toLowerCase();
  if (!raw) {
    return null;
  }

  // Strip scheme or wildcard prefixes users commonly paste
  raw = raw.replace(/^\*\./, "");
  if (raw.includes("://")) {
    try {
      const parsed = new URL(raw);
      raw = parsed.hostname.toLowerCase();
    } catch {
      return null;
    }
  } else {
    // Strip path, query, fragment, and port
    raw = raw.split(/[/?#]/, 1)[0];
    raw = raw.split(":", 1)[0];
  }

  // Strip leading/trailing dots and optional leading www.
  raw = raw.replace(/^\.+|\.+$/g, "");
  if (raw.startsWith("www.")) {
    raw = raw.slice(4);
  }

  if (!raw || raw.length > 253) {
    return null;
  }

  if (!DOMAIN_REGEX.test(raw)) {
    return null;
  }

  return raw;
}

/**
 * Extracts normalized hostname from a browser tab URL.
 * Returns null for chrome://, edge://, about:, file://, etc.
 */
export function extractHttpDomain(urlString) {
  if (typeof urlString !== "string") {
    return null;
  }
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return normalizeDomain(parsed.hostname);
  } catch {
    return null;
  }
}

/**
 * Checks if hostname matches any domain in allowlist (exact match or subdomain).
 */
export function isDomainInList(hostname, domainList) {
  const normalizedHost = normalizeDomain(hostname);
  if (!normalizedHost || !Array.isArray(domainList) || domainList.length === 0) {
    return false;
  }

  return domainList.some((entry) => {
    const normalizedEntry = normalizeDomain(entry);
    if (!normalizedEntry) {
      return false;
    }
    return (
      normalizedHost === normalizedEntry ||
      normalizedHost.endsWith(`.${normalizedEntry}`)
    );
  });
}

/**
 * Sanitizes an array of domains into unique, sorted valid entries.
 */
export function sanitizeDomainList(list, maxLength = 500) {
  if (!Array.isArray(list)) {
    return [];
  }
  const unique = new Set();
  for (const item of list) {
    const normalized = normalizeDomain(item);
    if (normalized) {
      unique.add(normalized);
      if (unique.size >= maxLength) {
        break;
      }
    }
  }
  return Array.from(unique).sort();
}

/**
 * Basic validation for user CSS selectors to avoid breaking injected stylesheet.
 */
export function sanitizeSelectorList(list, maxLength = 200) {
  if (!Array.isArray(list)) {
    return [];
  }
  const unique = new Set();
  for (const item of list) {
    if (typeof item !== "string") {
      continue;
    }
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 300) {
      continue;
    }
    // Disallow characters that can break out of a CSS selector block
    if (/[{};@]|\/\*|\*\//.test(trimmed)) {
      continue;
    }
    unique.add(trimmed);
    if (unique.size >= maxLength) {
      break;
    }
  }
  return Array.from(unique);
}
