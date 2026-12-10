import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { refreshLongLivedToken } from "@/lib/instagram";

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const threshold = new Date(Date.now() + FOURTEEN_DAYS_MS).toISOString();

  const { data: accounts, error } = await admin
    .from("instagram_accounts")
    .select("id, username, encrypted_access_token, token_expires_at")
    .lt("token_expires_at", threshold);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let refreshed = 0;
  let failed = 0;

  for (const row of accounts ?? []) {
    try {
      const currentToken = decryptSecret(row.encrypted_access_token);
      const next = await refreshLongLivedToken(currentToken);
      const nextExpiresAt = new Date(
        Date.now() + next.expires_in * 1000
      ).toISOString();

      const { error: updateErr } = await admin
        .from("instagram_accounts")
        .update({
          encrypted_access_token: encryptSecret(next.access_token),
          token_expires_at: nextExpiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);

      if (updateErr) {
        failed += 1;
      } else {
        refreshed += 1;
      }
    } catch {
      failed += 1;
    }
  }

  return NextResponse.json({
    checked: accounts?.length ?? 0,
    refreshed,
    failed,
  });
}
