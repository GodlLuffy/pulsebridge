import { BRAND } from "@/lib/brand";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: {BRAND.lastUpdated}</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              1. Information We Collect
            </h2>
            <p className="mt-1">
              When you sign up for {BRAND.name}, we store your email address and
              authentication details via Supabase. When you connect your Instagram
              Professional account through official Meta OAuth, we store your encrypted
              Instagram access token, Instagram user ID, username, and the content
              calendars or media drafts you choose to save.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              2. How We Use Your Data
            </h2>
            <p className="mt-1">
              Your data is used solely to power the bridge between your chosen AI
              assistant (Claude or Antigravity) and your Instagram Professional
              account. We never sell your personal data, never ask for your Instagram
              password, and never publish posts or replies without your explicit
              confirmation.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Security &amp; Isolation
            </h2>
            <p className="mt-1">
              Instagram access tokens are encrypted before storage, MCP API keys are
              cryptographically hashed, and each user&apos;s data is isolated in
              PostgreSQL.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              4. Data Deletion
            </h2>
            <p className="mt-1">
              You can delete all of your stored data at any time from the{" "}
              <a href="/delete-data" className="font-medium text-indigo-600 underline">
                Delete My Data
              </a>{" "}
              page, or by revoking app access in your Instagram settings.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
