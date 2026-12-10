import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { ConnectAiClient } from "@/components/ConnectAiClient";

export default async function ConnectAiPage() {
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/connect-ai");
  }

  const hdrs = await headers();
  const host = hdrs.get("host") || "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const mcpUrl = `${proto}://${host}/mcp`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Connect AI</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create an API key and connect Antigravity or Claude Code to your hosted{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">/mcp</code>{" "}
          server.
        </p>
      </div>

      <ConnectAiClient mcpUrl={mcpUrl} />
    </div>
  );
}
