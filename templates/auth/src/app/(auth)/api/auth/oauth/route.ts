import { NextResponse } from "next/server";

import { sanitizeRedirectPath } from "@/lib/api/request";
import { routeHandler } from "@/lib/api/route-handler";
import { HTTP_STATUS_CODES } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";
import { routes } from "@/utils/routes";

// Starts Google sign-in. Unexpected failures are logged and answered by
// routeHandler.
export const GET = routeHandler({ rateLimit: "auth" }, async ({ context, request }) => {
  const url = new URL(request.url);
  const redirectTo = sanitizeRedirectPath(url.searchParams.get("redirectTo"), routes.dashboard);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${context.baseUrl}/api/auth/callback?redirectTo=${encodeURIComponent(redirectTo)}`,
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: HTTP_STATUS_CODES.SERVER_ERROR });
  }

  if (!data?.url) {
    return NextResponse.json({ error: "Missing OAuth redirect URL" }, { status: HTTP_STATUS_CODES.SERVER_ERROR });
  }

  // The frontend redirects the browser to this URL.
  return NextResponse.json({ url: data.url });
});
