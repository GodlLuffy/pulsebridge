import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/SignOutButton";
import {
  BarChart3,
  CalendarDays,
  Image as ImageIcon,
  KeyRound,
  Users,
} from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";

export default async function DashboardPage() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <h1 className="text-xl font-bold">Supabase Not Configured Yet</h1>
          <p className="mt-2 text-sm text-amber-800">
            Add <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and{" "}
            <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            to <code className="rounded bg-amber-100 px-1">.env.local</code>, then restart
            the server to enable login and your dashboard.
          </p>
        </div>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SignOutButton />
        </div>
      </div>

      {/* Instagram Connection Card (Phase 2 will wire OAuth here) */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white">
              <InstagramIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Instagram Professional Account
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Connect your Business or Creator account using official Instagram
                Login. We never ask for your password.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled
            title="Available in Phase 2"
            className="inline-flex shrink-0 cursor-not-allowed items-center gap-2 rounded-xl bg-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-500"
          >
            <InstagramIcon className="h-4 w-4" />
            Connect Instagram (Phase 2)
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Followers</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">—</p>
          <p className="mt-1 text-xs text-slate-500">
            Connect Instagram in Phase 2 to load live stats
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Posts</span>
            <ImageIcon className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">—</p>
          <p className="mt-1 text-xs text-slate-500">
            Total media count from your profile
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Engagement</span>
            <BarChart3 className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">—</p>
          <p className="mt-1 text-xs text-slate-500">
            Powered by instagram_business_manage_insights
          </p>
        </div>
      </div>

      {/* Next Steps */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Link
          href="/connect-ai"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 transition-colors"
        >
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600">
              Connect AI (Claude &amp; Antigravity) →
            </h3>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Get your MCP server URL and create API keys (coming in Phase 3 &amp; 4).
          </p>
        </Link>

        <Link
          href="/calendar"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-violet-300 transition-colors"
        >
          <div className="flex items-center gap-3">
            <CalendarDays className="h-5 w-5 text-violet-600" />
            <h3 className="font-semibold text-slate-900 group-hover:text-violet-600">
              30-Day Content Calendar →
            </h3>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            View and edit the 30-day growth plan generated by your AI (coming in
            Phase 5).
          </p>
        </Link>
      </div>
    </div>
  );
}
