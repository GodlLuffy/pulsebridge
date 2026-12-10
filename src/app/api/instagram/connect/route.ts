import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  buildInstagramAuthUrl,
  getInstagramRedirectUri,
  isInstagramConfigured,
} from "@/lib/instagram";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);

  if (!isInstagramConfigured()) {
    return NextResponse.redirect(
      `${origin}/dashboard?ig_error=${encodeURIComponent(
        "Instagram App ID/Secret are not configured yet in .env.local."
      )}`
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?next=/dashboard`);
  }

  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = getInstagramRedirectUri(origin);
  const authUrl = buildInstagramAuthUrl(state, redirectUri);

  const response = NextResponse.redirect(authUrl);
  response.cookies.set("ig_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 10,
    path: "/",
  });

  return response;
}
