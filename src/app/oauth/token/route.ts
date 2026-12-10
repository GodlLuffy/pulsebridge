import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sha256 } from "@/lib/crypto";
import { verifyPkceS256 } from "@/lib/oauth";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

async function parseTokenBody(request: Request): Promise<Record<string, string>> {
  const ct = request.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    const json = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(json)) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  }
  const text = await request.text();
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  params.forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

export async function POST(request: Request) {
  const body = await parseTokenBody(request);
  const grantType = body.grant_type;
  const admin = createAdminClient();

  if (grantType === "authorization_code") {
    const { code, redirect_uri, client_id, code_verifier } = body;
    if (!code || !redirect_uri || !client_id || !code_verifier) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "Missing required token parameters." },
        { status: 400 }
      );
    }

    const { data: codeRow } = await admin
      .from("oauth_codes")
      .select("*")
      .eq("code_hash", sha256(code))
      .is("used_at", null)
      .maybeSingle();

    if (
      !codeRow ||
      codeRow.client_id !== client_id ||
      codeRow.redirect_uri !== redirect_uri ||
      new Date(codeRow.expires_at).getTime() < Date.now()
    ) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    }

    if (!verifyPkceS256(code_verifier, codeRow.code_challenge)) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "PKCE verification failed." },
        { status: 400 }
      );
    }

    await admin
      .from("oauth_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("code_hash", codeRow.code_hash);

    const accessToken = `pb_oauth_${crypto.randomBytes(24).toString("hex")}`;
    const refreshToken = `pb_refresh_${crypto.randomBytes(24).toString("hex")}`;
    const accessExpiresAt = new Date(Date.now() + 3600 * 1000).toISOString();
    const refreshExpiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

    const { error: insertErr } = await admin.from("oauth_tokens").insert({
      user_id: codeRow.user_id,
      client_id,
      access_token_hash: sha256(accessToken),
      refresh_token_hash: sha256(refreshToken),
      scope: codeRow.scope || "mcp",
      resource: codeRow.resource,
      access_expires_at: accessExpiresAt,
      refresh_expires_at: refreshExpiresAt,
    });

    if (insertErr) {
      return NextResponse.json({ error: "server_error" }, { status: 500 });
    }

    return NextResponse.json(
      {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: refreshToken,
        scope: codeRow.scope || "mcp",
      },
      { headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } }
    );
  }

  if (grantType === "refresh_token") {
    const { refresh_token } = body;
    if (!refresh_token) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }

    const { data: tokenRow } = await admin
      .from("oauth_tokens")
      .select("*")
      .eq("refresh_token_hash", sha256(refresh_token))
      .is("revoked_at", null)
      .maybeSingle();

    if (!tokenRow || new Date(tokenRow.refresh_expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    }

    const accessToken = `pb_oauth_${crypto.randomBytes(24).toString("hex")}`;
    const nextRefreshToken = `pb_refresh_${crypto.randomBytes(24).toString("hex")}`;
    const accessExpiresAt = new Date(Date.now() + 3600 * 1000).toISOString();
    const refreshExpiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

    await admin
      .from("oauth_tokens")
      .update({
        access_token_hash: sha256(accessToken),
        refresh_token_hash: sha256(nextRefreshToken),
        access_expires_at: accessExpiresAt,
        refresh_expires_at: refreshExpiresAt,
      })
      .eq("id", tokenRow.id);

    return NextResponse.json(
      {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: nextRefreshToken,
        scope: tokenRow.scope || "mcp",
      },
      { headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } }
    );
  }

  return NextResponse.json({ error: "unsupported_grant_type" }, { status: 400 });
}
