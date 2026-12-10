import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { refreshLongLivedToken } from "@/lib/instagram";

export interface StoredInstagramAccount {
  id: string;
  user_id: string;
  ig_user_id: string;
  username: string;
  name: string | null;
  account_type: string | null;
  profile_picture_url: string | null;
  followers_count: number;
  follows_count: number;
  media_count: number;
  access_token: string;
  token_expires_at: string;
  scopes: string[];
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Loads the user's Instagram account and automatically refreshes the token if it expires within 7 days.
 */
export async function getValidInstagramAccount(
  userId: string
): Promise<StoredInstagramAccount | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("instagram_accounts")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  let accessToken = decryptSecret(data.encrypted_access_token);
  let tokenExpiresAt = data.token_expires_at as string;

  const expiresMs = new Date(tokenExpiresAt).getTime();
  if (Number.isFinite(expiresMs) && expiresMs - Date.now() < SEVEN_DAYS_MS) {
    try {
      const refreshed = await refreshLongLivedToken(accessToken);
      accessToken = refreshed.access_token;
      tokenExpiresAt = new Date(
        Date.now() + refreshed.expires_in * 1000
      ).toISOString();

      await admin
        .from("instagram_accounts")
        .update({
          encrypted_access_token: encryptSecret(accessToken),
          token_expires_at: tokenExpiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.id);
    } catch {
      // Keep existing token if refresh fails transiently; cron job will retry.
    }
  }

  return {
    id: data.id,
    user_id: data.user_id,
    ig_user_id: data.ig_user_id,
    username: data.username,
    name: data.name,
    account_type: data.account_type,
    profile_picture_url: data.profile_picture_url,
    followers_count: data.followers_count ?? 0,
    follows_count: data.follows_count ?? 0,
    media_count: data.media_count ?? 0,
    access_token: accessToken,
    token_expires_at: tokenExpiresAt,
    scopes: data.scopes ?? [],
  };
}
