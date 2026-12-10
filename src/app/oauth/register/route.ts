import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    client_name?: string;
    redirect_uris?: unknown;
    grant_types?: unknown;
    token_endpoint_auth_method?: string;
  } | null;

  if (!body || !Array.isArray(body.redirect_uris) || body.redirect_uris.length === 0) {
    return NextResponse.json(
      { error: "invalid_client_metadata", error_description: "redirect_uris is required." },
      { status: 400 }
    );
  }

  const redirectUris = body.redirect_uris.filter(
    (u): u is string =>
      typeof u === "string" &&
      (u.startsWith("https://") || u.startsWith("http://localhost") || u.startsWith("http://127.0.0.1"))
  );

  if (redirectUris.length === 0) {
    return NextResponse.json(
      {
        error: "invalid_redirect_uri",
        error_description: "At least one valid HTTPS or localhost redirect_uri is required.",
      },
      { status: 400 }
    );
  }

  const clientId = `pb_dcr_${crypto.randomBytes(16).toString("hex")}`;
  const clientName =
    typeof body.client_name === "string" && body.client_name.trim()
      ? body.client_name.trim().slice(0, 100)
      : "MCP Client";
  const grantTypes = Array.isArray(body.grant_types)
    ? body.grant_types.filter((g): g is string => typeof g === "string")
    : ["authorization_code", "refresh_token"];
  const authMethod =
    body.token_endpoint_auth_method === "client_secret_post" ? "client_secret_post" : "none";

  const admin = createAdminClient();
  const { error } = await admin.from("oauth_clients").insert({
    client_id: clientId,
    client_name: clientName,
    redirect_uris: redirectUris,
    grant_types: grantTypes,
    token_endpoint_auth_method: authMethod,
  });

  if (error) {
    return NextResponse.json(
      { error: "server_error", error_description: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: grantTypes,
      token_endpoint_auth_method: authMethod,
      client_id_issued_at: Math.floor(Date.now() / 1000),
    },
    {
      status: 201,
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
