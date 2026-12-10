import Link from "next/link";
import { BRAND } from "@/lib/brand";
import {
  ArrowLeftRight,
  Bot,
  CalendarDays,
  CheckCircle2,
  KeyRound,
  Lock,
  Server,
  ShieldCheck,
} from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              Official Instagram OAuth + Remote MCP Server
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Connect your Instagram Business account to{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 bg-clip-text text-transparent">
                Claude &amp; Antigravity
              </span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              {BRAND.name} sits in the middle as your private MCP bridge. Let your AI
              read your real Instagram insights, plan a 30-day content calendar, and
              prepare posts — while you keep full control and approve every publish.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/login?mode=signup"
                className="w-full rounded-xl bg-indigo-600 px-6 py-3.5 text-center text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors sm:w-auto"
              >
                Create Free Account
              </Link>
              <Link
                href="/#how-it-works"
                className="w-full rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors sm:w-auto"
              >
                See the 3-Step Flow
              </Link>
            </div>
          </div>

          {/* 3-Step Visual Diagram */}
          <div id="how-it-works" className="mt-16">
            <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-slate-400">
              How the 3-part connection works
            </p>
            <div className="grid items-center gap-4 md:grid-cols-5">
              {/* Step 1: AI */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Bot className="h-6 w-6" />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  1. Your AI Assistant
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  Claude or Antigravity
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Ask in plain English: &ldquo;Create a 30-day calendar to grow my
                  business profile.&rdquo;
                </p>
              </div>

              {/* Arrow */}
              <div className="hidden items-center justify-center md:flex">
                <div className="flex flex-col items-center gap-1 text-slate-400">
                  <ArrowLeftRight className="h-6 w-6 text-indigo-500" />
                  <span className="text-[11px] font-medium">HTTPS / MCP</span>
                </div>
              </div>

              {/* Step 2: MCP Server */}
              <div className="rounded-2xl border-2 border-indigo-500 bg-white p-6 text-center shadow-md">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                  <Server className="h-6 w-6" />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-violet-600">
                  2. Middle Bridge
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  {BRAND.name} MCP Server
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Verifies your API key or OAuth, checks rate limits, and requires your
                  approval before publishing.
                </p>
              </div>

              {/* Arrow */}
              <div className="hidden items-center justify-center md:flex">
                <div className="flex flex-col items-center gap-1 text-slate-400">
                  <ArrowLeftRight className="h-6 w-6 text-rose-500" />
                  <span className="text-[11px] font-medium">Official OAuth</span>
                </div>
              </div>

              {/* Step 3: Instagram */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                  <InstagramIcon className="h-6 w-6" />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-rose-600">
                  3. Your Profile
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  Instagram Professional
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Business or Creator account connected via official Instagram Login.
                  Never share your password.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Everything you need to grow safely with AI
          </h2>
          <p className="mt-3 text-slate-600">
            Designed for creators and business owners — no coding required to use.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <KeyRound className="h-6 w-6 text-indigo-600" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Works with Claude &amp; Antigravity
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Connect Claude web/app via OAuth custom connector, or connect Antigravity
              and Claude Code with a single URL and API key.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <CalendarDays className="h-6 w-6 text-violet-600" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              30-Day Content Calendar
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              AI reads your real insights, asks about your niche and offer, and builds
              a 30-day plan you can view and edit on your dashboard.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Approval Before Publishing
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Nothing goes live without you. Publish and reply tools create a draft
              first and only run after your explicit confirmation.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Lock className="h-6 w-6 text-slate-700" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Encrypted Tokens &amp; Isolated Data
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Instagram tokens are encrypted at rest, API keys are hashed, and every
              user&apos;s data is strictly separated.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:col-span-2">
            <CheckCircle2 className="h-6 w-6 text-rose-600" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              9 Official MCP Tools Built In
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">get_profile</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">list_posts</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">get_insights</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">save_calendar</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">get_calendar</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">publish_post</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">publish_reel</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">list_comments</code>,{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">reply_to_comment</code>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
