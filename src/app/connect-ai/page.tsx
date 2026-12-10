import Link from "next/link";
import { KeyRound } from "lucide-react";

export default function ConnectAiPlaceholderPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 text-indigo-600">
          <KeyRound className="h-6 w-6" />
          <h1 className="text-2xl font-bold text-slate-900">Connect AI</h1>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          In <strong>Phase 3 &amp; Phase 4</strong>, you will see your hosted{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">/mcp</code> server URL
          here, create &amp; delete API keys, and copy-paste the setup for Antigravity,
          Claude Code, and Claude web/app.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
