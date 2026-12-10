import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/oauth";

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);

  return NextResponse.json(
    {
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      scopes_supported: ["mcp"],
      bearer_methods_supported: ["header"],
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
