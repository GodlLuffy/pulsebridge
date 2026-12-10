import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveOAuthClient } from "@/lib/oauth";
import { BRAND } from "@/lib/brand";
import { ShieldCheck } from "lucide-react";

export default async function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const clientId = params.client_id ?? "";
  const redirectUri = params.redirect_uri ?? "";
  const responseType = params.response_type ?? "";
  const state = params.state ?? "";
  const codeChallenge = params.code_challenge ?? "";
  const codeChallengeMethod = params.code_challenge_method ?? "S256";
  const scope = params.scope ?? "mcp";
  const resource = params.resource ?? "";

  const supabase = await createClient();
  if (!supabase) {
    return <div className="p-8 text-center">Supabase is not configured.</div>;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v) qs.set(k, v);
    }
    const nextPath = `/oauth/authorize?${qs.toString()}`;
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const client = await resolveOAuthClient(clientId);
  const validRedirect = client && client.redirect_uris.includes(redirectUri);

  if (
    !client ||
    !validRedirect ||
    responseType !== "code" ||
    !codeChallenge ||
    codeChallengeMethod !== "S256"
  ) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-rose-700">Invalid OAuth Request</h1>
          <p className="mt-2 text-sm text-slate-600">
            This OAuth request is missing required PKCE parameters, uses an
            unregistered client, or has an invalid redirect URI.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 text-indigo-600">
          <ShieldCheck className="h-6 w-6" />
          <h1 className="text-xl font-bold text-slate-900">
            Authorize {client.client_name}
          </h1>
        </div>

        <p className="mt-3 text-sm text-slate-600">
          Signed in as <strong className="text-slate-900">{user.email}</strong>.
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">
            {client.client_name} is requesting access to your {BRAND.name} MCP tools:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
            <li>Read your Instagram profile, posts, and insights</li>
            <li>View and save your 30-day content calendar</li>
            <li>Create publish &amp; reply drafts (still requires your approval)</li>
          </ul>
          <p className="mt-3 text-[11px] text-slate-500">
            Verified via{" "}
            {client.kind === "cimd"
              ? "Client ID Metadata Document (CIMD)"
              : "Dynamic Client Registration (DCR)"}
            .
          </p>
        </div>

        <form action="/api/oauth/approve" method="POST" className="mt-6 flex gap-3">
          <input type="hidden" name="client_id" value={clientId} />
          <input type="hidden" name="redirect_uri" value={redirectUri} />
          <input type="hidden" name="state" value={state} />
          <input type="hidden" name="code_challenge" value={codeChallenge} />
          <input type="hidden" name="code_challenge_method" value={codeChallengeMethod} />
          <input type="hidden" name="scope" value={scope} />
          <input type="hidden" name="resource" value={resource} />

          <a
            href={`${redirectUri}?error=access_denied${state ? `&state=${encodeURIComponent(state)}` : ""}`}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </a>
          <button
            type="submit"
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Approve &amp; Connect
          </button>
        </form>
      </div>
    </div>
  );
}
