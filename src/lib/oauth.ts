import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ResolvedOAuthClient {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
  kind: "cimd" | "dcr";
}

export function getPublicOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function verifyPkceS256(verifier: string, challenge: string): boolean {
  const digest = crypto.createHash("sha256").update(verifier).digest("base64url");
  return digest === challenge;
}

/**
 * Resolves an OAuth client via either:
 * 1. Client ID Metadata Document (CIMD) when client_id is an https:// URL
 * 2. Dynamic Client Registration (DCR) stored in PostgreSQL oauth_clients
 */
export async function resolveOAuthClient(
  clientId: string
): Promise<ResolvedOAuthClient | null> {
  if (!clientId) return null;

  // 1. Client ID Metadata Document (CIMD)
  if (clientId.startsWith("https://")) {
    try {
      const parsed = new URL(clientId);
      if (parsed.protocol !== "https:") return null;

      const res = await fetch(clientId, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;

      const doc = (await res.json()) as {
        client_id?: string;
        client_name?: string;
        redirect_uris?: unknown;
      };

      if (doc.client_id !== clientId || !Array.isArray(doc.redirect_uris)) {
        return null;
      }

      const redirectUris = doc.redirect_uris.filter(
        (u): u is string => typeof u === "string" && u.startsWith("https://")
      );
      if (redirectUris.length === 0) return null;

      return {
        client_id: clientId,
        client_name:
          typeof doc.client_name === "string" && doc.client_name.trim()
            ? doc.client_name.trim()
            : parsed.hostname,
        redirect_uris: redirectUris,
        kind: "cimd",
      };
    } catch {
      return null;
    }
  }

  // 2. Dynamic Client Registration (DCR)
  const admin = createAdminClient();
  const { data } = await admin
    .from("oauth_clients")
    .select("client_id, client_name, redirect_uris")
    .eq("client_id", clientId)
    .maybeSingle();

  if (!data) return null;

  return {
    client_id: data.client_id,
    client_name: data.client_name,
    redirect_uris: data.redirect_uris ?? [],
    kind: "dcr",
  };
}
