import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getValidInstagramAccount } from "@/lib/instagram-account";
import {
  fetchInstagramInsights,
  fetchInstagramMedia,
  fetchInstagramProfile,
  isInstagramConfigured,
  type InstagramMediaItem,
} from "@/lib/instagram";
import { SignOutButton } from "@/components/SignOutButton";
import { InstagramIcon } from "@/components/InstagramIcon";
import { MediaUploadPanel } from "@/components/MediaUploadPanel";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Users,
} from "lucide-react";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ ig_connected?: string; ig_error?: string }>;
}) {
  const params = await searchParams;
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
            the server.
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

  const igConfigured = isInstagramConfigured();
  let igAccount = null;
  let liveLoadError: string | null = null;
  let recentMedia: InstagramMediaItem[] = [];
  let followers = 0;
  let postsCount = 0;
  let avgEngagementText = "—";
  let engagementSubtext = "Connect Instagram to load engagement";

  try {
    igAccount = await getValidInstagramAccount(user.id);
  } catch {
    // Table may not exist yet before running Phase 2 SQL migration
  }

  if (igAccount) {
    followers = igAccount.followers_count;
    postsCount = igAccount.media_count;

    try {
      const [profile, media, insights] = await Promise.all([
        fetchInstagramProfile(igAccount.access_token, igAccount.ig_user_id),
        fetchInstagramMedia(igAccount.access_token, 6, igAccount.ig_user_id),
        fetchInstagramInsights(igAccount.ig_user_id, igAccount.access_token),
      ]);

      followers = profile.followers_count ?? followers;
      postsCount = profile.media_count ?? postsCount;
      recentMedia = media;

      if (media.length > 0) {
        const totalInteractions = media.reduce(
          (sum, m) => sum + (m.like_count ?? 0) + (m.comments_count ?? 0),
          0
        );
        const avgPerPost = (totalInteractions / media.length).toFixed(1);
        avgEngagementText = `${avgPerPost} / post`;
        engagementSubtext = insights.available && insights.metrics.reach
          ? `24h Reach: ${insights.metrics.reach.toLocaleString()} · Avg likes+comments on last ${media.length} posts`
          : `Avg likes + comments across last ${media.length} posts`;
      } else {
        avgEngagementText = "0";
        engagementSubtext = "No posts found yet";
      }
    } catch (err) {
      liveLoadError =
        err instanceof Error ? err.message : "Could not refresh live Instagram stats.";
    }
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

      {params.ig_connected === "1" && (
        <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>Instagram Professional account connected successfully!</span>
        </div>
      )}

      {(params.ig_error || liveLoadError) && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <span>{params.ig_error || liveLoadError}</span>
        </div>
      )}

      {/* Instagram Connection Card */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white">
              <InstagramIcon className="h-6 w-6" />
            </div>
            <div>
              {igAccount ? (
                <>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      @{igAccount.username}
                    </h2>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Connected ({igAccount.account_type || "Professional"})
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Token auto-refreshes before{" "}
                    {new Date(igAccount.token_expires_at).toLocaleDateString()}.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Instagram Professional Account
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Connect your Business or Creator account using official Instagram
                    Login. We never ask for your password.
                  </p>
                </>
              )}
            </div>
          </div>

          {igAccount ? (
            <form action="/api/instagram/disconnect" method="POST">
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                Disconnect
              </button>
            </form>
          ) : igConfigured ? (
            <a
              href="/api/instagram/connect"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
            >
              <InstagramIcon className="h-4 w-4" />
              Connect Instagram
            </a>
          ) : (
            <span className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
              Add INSTAGRAM_APP_ID &amp; SECRET to .env.local
            </span>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Followers</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {igAccount ? followers.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {igAccount ? "Live from Instagram Graph API" : "Connect Instagram to load"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Posts</span>
            <ImageIcon className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {igAccount ? postsCount.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Total media count from your profile
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Engagement</span>
            <BarChart3 className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{avgEngagementText}</p>
          <p className="mt-1 text-xs text-slate-500">{engagementSubtext}</p>
        </div>
      </div>

      {/* Recent Posts */}
      {recentMedia.length > 0 && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Recent Posts</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentMedia.map((post) => (
              <div
                key={post.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div>
                  <span className="inline-block rounded bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {post.media_type || "POST"}
                  </span>
                  <p className="mt-2 line-clamp-3 text-sm text-slate-700">
                    {post.caption || "(No caption)"}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    ♥ {post.like_count ?? 0} · 💬 {post.comments_count ?? 0}
                  </span>
                  {post.permalink && (
                    <a
                      href={post.permalink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Supabase Storage Media Upload */}
      <MediaUploadPanel userId={user.id} />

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
