/**
 * Public origin of the current request. Behind a proxy the forwarded headers are
 * authoritative; otherwise the origin of the request URL is used.
 */
export function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();

  if (!forwardedHost) {
    return url.origin;
  }

  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto || url.protocol.replace(":", "");

  return `${protocol}://${forwardedHost}`;
}

/** Stand-in origin for resolving a path the way a browser would. */
const PLACEHOLDER_ORIGIN = "http://redirect.invalid";

/**
 * Accepts only same-site absolute paths and falls back to the provided default
 * otherwise. The value is resolved like a browser resolves it, because browsers
 * read "//host" as protocol-relative, treat "\" as "/" and drop tabs and line
 * breaks, so "/\t/host" also leaves the site.
 */
export function sanitizeRedirectPath(value: string | null | undefined, fallback: string): string {
  if (!value || !value.startsWith("/")) {
    return fallback;
  }

  let url: URL;

  try {
    url = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return fallback;
  }

  if (url.origin !== PLACEHOLDER_ORIGIN) {
    return fallback;
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * True when a browser sent a state-changing request from another origin, which
 * is how cross-site request forgery arrives. Requests without browser metadata
 * (server-to-server calls, webhooks) pass: they carry no ambient credentials.
 */
export function isCrossSiteRequest(request: Request): boolean {
  if (SAFE_METHODS.has(request.method)) {
    return false;
  }

  const fetchSite = request.headers.get("sec-fetch-site");

  if (fetchSite) {
    return fetchSite !== "same-origin" && fetchSite !== "none";
  }

  // Browsers without fetch metadata still send Origin on these methods.
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).host !== new URL(getRequestOrigin(request)).host;
  } catch {
    return true;
  }
}
