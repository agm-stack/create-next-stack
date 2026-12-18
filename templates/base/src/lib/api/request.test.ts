import { describe, expect, it } from "vitest";

import { getRequestOrigin, isCrossSiteRequest, sanitizeRedirectPath } from "./request";

function makeRequest(headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/test?x=1", { headers });
}

describe("getRequestOrigin", () => {
  it("falls back to the request URL origin", () => {
    expect(getRequestOrigin(makeRequest())).toBe("http://localhost:3000");
  });

  it("prefers forwarded host and protocol", () => {
    expect(getRequestOrigin(makeRequest({
      "x-forwarded-host": "example.com",
      "x-forwarded-proto": "https",
    }))).toBe("https://example.com");
  });

  it("uses the first value of comma separated forwarded headers", () => {
    expect(getRequestOrigin(makeRequest({
      "x-forwarded-host": "example.com, internal",
      "x-forwarded-proto": "https,http",
    }))).toBe("https://example.com");
  });

  it("uses the request protocol when only the forwarded host is set", () => {
    expect(getRequestOrigin(makeRequest({ "x-forwarded-host": "example.com" }))).toBe("http://example.com");
  });
});

describe("sanitizeRedirectPath", () => {
  it("keeps same-site paths", () => {
    expect(sanitizeRedirectPath("/dashboard?a=1", "/")).toBe("/dashboard?a=1");
  });

  it.each(["//evil.com", "https://evil.com", "/\\evil.com", "dashboard", "", null, undefined])(
    "rejects %s",
    (value) => {
      expect(sanitizeRedirectPath(value, "/safe")).toBe("/safe");
    },
  );

  // Browsers strip tabs and line breaks, turning these into "//evil.com".
  it.each(["/\t/evil.com", "/\n/evil.com", "/\r/evil.com", "/\t\\evil.com"])(
    "rejects control characters that hide a host (%j)",
    (value) => {
      expect(sanitizeRedirectPath(value, "/safe")).toBe("/safe");
    },
  );
});

describe("isCrossSiteRequest", () => {
  function post(headers: Record<string, string> = {}) {
    return new Request("http://localhost:3000/api/test", { headers, method: "POST" });
  }

  it("ignores safe methods", () => {
    expect(isCrossSiteRequest(makeRequest({ "sec-fetch-site": "cross-site" }))).toBe(false);
  });

  it("trusts fetch metadata when the browser sends it", () => {
    expect(isCrossSiteRequest(post({ "sec-fetch-site": "same-origin" }))).toBe(false);
    expect(isCrossSiteRequest(post({ "sec-fetch-site": "none" }))).toBe(false);
    expect(isCrossSiteRequest(post({ "sec-fetch-site": "same-site" }))).toBe(true);
    expect(isCrossSiteRequest(post({ "sec-fetch-site": "cross-site" }))).toBe(true);
  });

  it("falls back to comparing Origin with the request host", () => {
    expect(isCrossSiteRequest(post({ origin: "http://localhost:3000" }))).toBe(false);
    expect(isCrossSiteRequest(post({ origin: "https://example.com", "x-forwarded-host": "example.com" }))).toBe(false);
    expect(isCrossSiteRequest(post({ origin: "https://evil.com" }))).toBe(true);
    expect(isCrossSiteRequest(post({ origin: "null" }))).toBe(true);
  });

  it("lets requests without browser metadata through", () => {
    expect(isCrossSiteRequest(post())).toBe(false);
  });
});
