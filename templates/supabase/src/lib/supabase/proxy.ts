import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

import { getSupabaseConfig } from "./config";

import type { NextRequest } from "next/server";

/**
 * Creates a Supabase client bound to a proxy request. Session cookies refreshed
 * by Supabase are written to both the request and the response, so the response
 * must be read through `getResponse()` after any auth call. A different
 * response, such as a redirect, must go through `withSession()` or the
 * refreshed session is lost.
 */
export function createProxyClient(request: NextRequest) {
  const { publishableKey, url } = getSupabaseConfig();
  let response = NextResponse.next({ request });
  // Supabase sends the cache headers only with its first cookie write, so they
  // are kept here and reapplied whenever the response is rebuilt.
  const sessionHeaders: Record<string, string> = {};

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, options, value }) => response.cookies.set(name, value, options));

        // A response that sets auth cookies must not be cached by a CDN or
        // proxy, or one user's session could be served to another.
        Object.assign(sessionHeaders, headers);
        Object.entries(sessionHeaders).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  /** Copies the refreshed session cookies and their cache headers onto another response. */
  const withSession = (target: NextResponse) => {
    response.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
    Object.entries(sessionHeaders).forEach(([name, value]) => target.headers.set(name, value));

    return target;
  };

  return { getResponse: () => response, supabase, withSession };
}
