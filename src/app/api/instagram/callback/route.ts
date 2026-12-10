import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptSecret } from "@/lib/crypto";
import {
  exchangeCodeForShortToken,
  exchangeForLongLivedToken,
  fetchInstagramProfile,
  getInstagramRedirectUri,
  INSTAGRAM_SCOPES,
} from "@/lib/instagram";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error_description") || searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/dashboard?ig_error=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${origin}/dashboard?ig_error=${encodeURIComponent(
        "Missing authorization code or state from Instagram."
      )}`
    );
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("ig_oauth_state")?.value;
  if (!savedState || savedState !== state) {
    return NextResponse.redirect(
      `${origin}/dashboard?ig_error=${encodeURIComponent(
        "Invalid OAuth state. Please try connecting Instagram again."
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

  try {
    const redirectUri = getInstagramRedirectUri(origin);
    const shortToken = await exchangeCodeForShortToken(code, redirectUri);
    const longToken = await exchangeForLongLivedToken(shortToken.access_token);
    const profile = await fetchInstagramProfile(longToken.access_token);

    const encryptedToken = encryptSecret(longToken.access_token);
    const expiresAt = new Date(
      Date.now() + longToken.expires_in * 1000
    ).toISOString();

    const row = {
      user_id: user.id,
      ig_user_id: profile.user_id || shortToken.user_id,
      username: profile.username,
      name: profile.name ?? null,
      account_type: profile.account_type ?? null,
      profile_picture_url: profile.profile_picture_url ?? null,
      followers_count: profile.followers_count ?? 0,
      follows_count: profile.follows_count ?? 0,
      media_count: profile.media_count ?? 0,
      encrypted_access_token: encryptedToken,
      token_expires_at: expiresAt,
      scopes: [...INSTAGRAM_SCOPES],
      updated_at: new Date().toISOString(),
    };

    // Try authenticated user client first (uses publishable/anon key + RLS), fallback to admin client
    let dbError = (
      await supabase
        .from("instagram_accounts")
        .upsert(row, { onConflict: "user_id" })
    ).error;

    if (dbError) {
      const admin = createAdminClient();
      dbError = (
        await admin
          .from("instagram_accounts")
          .upsert(row, { onConflict: "user_id" })
      ).error;
    }

    if (dbError) {
      throw new Error(dbError.message);
    }

    const response = NextResponse.redirect(`${origin}/dashboard?ig_connected=1`);
    response.cookies.delete("ig_oauth_state");
    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to connect Instagram.";
    return NextResponse.redirect(
      `${origin}/dashboard?ig_error=${encodeURIComponent(message)}`
    );
  }
}
