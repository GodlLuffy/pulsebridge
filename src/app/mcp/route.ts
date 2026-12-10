import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sha256 } from "@/lib/crypto";
import { mcpHandler } from "@/lib/mcp-server";
import { getPublicOrigin } from "@/lib/oauth";

export const maxDuration = 60;

const RATE_LIMIT_PER_MINUTE = 60;

async function authenticateRequest(request: Request): Promise<{
  userId: string;
  token: string;
  clientId: string;
} | null> {
  const authHeader = request.headers.get("authorization");
  const xApiKey = request.headers.get("x-api-key");

  let rawToken: string | null = null;
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    rawToken = authHeader.slice(7).trim();
  } else if (xApiKey) {
    rawToken = xApiKey.trim();
  }

  if (!rawToken) return null;

  const admin = createAdminClient();
  const tokenHash = sha256(rawToken);

  // 1. Check OAuth 2.1 Access Tokens (Claude Web/App)
  if (rawToken.startsWith("pb_oauth_")) {
    const { data: oauthRow } = await admin
      .from("oauth_tokens")
      .select("user_id, client_id, access_expires_at, revoked_at")
      .eq("access_token_hash", tokenHash)
      .is("revoked_at", null)
      .maybeSingle();

    if (
      !oauthRow ||
      new Date(oauthRow.access_expires_at).getTime() < Date.now()
    ) {
      return null;
    }

    return {
      userId: oauthRow.user_id,
      token: rawToken,
      clientId: oauthRow.client_id,
    };
  }

  // 2. Check API Keys (Antigravity & Claude Code)
  const { data: keyRow } = await admin
    .from("api_keys")
    .select("id, user_id")
    .eq("key_hash", tokenHash)
    .maybeSingle();

  if (!keyRow) return null;

  await admin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyRow.id);

  return {
    userId: keyRow.user_id,
    token: rawToken,
    clientId: `apikey:${keyRow.id}`,
  };
}

async function checkRateLimit(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const now = new Date();
  now.setSeconds(0, 0);
  const windowMinute = now.toISOString();

  const { data: existing } = await admin
    .from("mcp_rate_limits")
    .select("request_count")
    .eq("user_id", userId)
    .eq("window_minute", windowMinute)
    .maybeSingle();

  if (!existing) {
    await admin
      .from("mcp_rate_limits")
      .upsert(
        { user_id: userId, window_minute: windowMinute, request_count: 1 },
        { onConflict: "user_id,window_minute" }
      );
    return true;
  }

  if (existing.request_count >= RATE_LIMIT_PER_MINUTE) {
    return false;
  }

  await admin
    .from("mcp_rate_limits")
    .update({ request_count: existing.request_count + 1 })
    .eq("user_id", userId)
    .eq("window_minute", windowMinute);

  return true;
}

async function handleMcp(request: Request) {
  const auth = await authenticateRequest(request);
  if (!auth) {
    const origin = getPublicOrigin(request);
    return NextResponse.json(
      { error: "Unauthorized. Provide a Bearer OAuth token or API key." },
      {
        status: 401,
        headers: {
          "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  const allowed = await checkRateLimit(auth.userId);
  if (!allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded (60 requests per minute)." },
      { status: 429 }
    );
  }

  return mcpHandler.fetch(request, {
    authInfo: {
      token: auth.token,
      clientId: auth.clientId,
      scopes: ["mcp"],
      extra: { userId: auth.userId },
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, MCP-Protocol-Version, Mcp-Session-Id",
    },
  });
}

export async function POST(request: Request) {
  return handleMcp(request);
}

export async function GET(request: Request) {
  return handleMcp(request);
}

export async function DELETE(request: Request) {
  return handleMcp(request);
}
