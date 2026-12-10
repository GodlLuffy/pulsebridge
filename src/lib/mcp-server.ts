import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { z } from "zod";
import { BRAND } from "@/lib/brand";
import { createAdminClient } from "@/lib/supabase/admin";
import { getValidInstagramAccount } from "@/lib/instagram-account";
import {
  fetchInstagramInsights,
  fetchInstagramMedia,
  fetchInstagramProfile,
  listInstagramComments,
  publishInstagramPhoto,
  publishInstagramReel,
  replyToInstagramComment,
} from "@/lib/instagram";

function jsonText(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorText(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

const CalendarDaySchema = z.object({
  date: z.string().describe("YYYY-MM-DD date"),
  post_type: z.enum(["Photo", "Carousel", "Reel", "Story"]).describe("Post format"),
  topic: z.string().describe("Post topic or hook"),
  caption: z.string().describe("Draft caption"),
  hashtags: z.array(z.string()).describe("Relevant hashtags"),
  best_time: z.string().describe("Suggested posting time, e.g. '6:00 PM'"),
  best_time_is_suggestion: z
    .boolean()
    .default(true)
    .describe("True when posting time is a suggestion to test rather than live follower activity data"),
  monetization_angle: z
    .string()
    .describe("How this post supports business goals without promising income"),
});

export const mcpHandler = createMcpHandler(
  (ctx) => {
    const userId = ctx.authInfo?.extra?.userId as string | undefined;

    const server = new McpServer({
      name: `${BRAND.name} Instagram MCP`,
      version: "1.0.0",
    });

    async function requireInstagram() {
      if (!userId) {
        throw new Error("Unauthorized: missing user context.");
      }
      const account = await getValidInstagramAccount(userId);
      if (!account) {
        throw new Error(
          `No Instagram Professional account is connected yet. Please connect Instagram on your ${BRAND.name} dashboard first.`
        );
      }
      return account;
    }

    // 1. get_profile
    server.registerTool(
      "get_profile",
      {
        description:
          "Get the connected Instagram Professional profile (username, account type, followers, posts count).",
        inputSchema: z.object({}),
      },
      async () => {
        try {
          const account = await requireInstagram();
          const profile = await fetchInstagramProfile(
            account.access_token,
            account.ig_user_id
          );
          return jsonText(profile);
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to load profile.");
        }
      }
    );

    // 2. list_posts
    server.registerTool(
      "list_posts",
      {
        description: "List recent Instagram posts with captions, media types, URLs, likes, and comments.",
        inputSchema: z.object({
          limit: z.number().int().min(1).max(25).default(12).describe("Number of recent posts to fetch"),
        }),
      },
      async ({ limit }) => {
        try {
          const account = await requireInstagram();
          const posts = await fetchInstagramMedia(
            account.access_token,
            limit,
            account.ig_user_id
          );
          return jsonText({ count: posts.length, posts });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to list posts.");
        }
      }
    );

    // 3. get_insights
    server.registerTool(
      "get_insights",
      {
        description:
          "Get Instagram account insights and recent post engagement. If follower activity data is unavailable, returns suggested posting times labeled as suggestions to test (not facts).",
        inputSchema: z.object({}),
      },
      async () => {
        try {
          const account = await requireInstagram();
          const [insights, posts] = await Promise.all([
            fetchInstagramInsights(account.ig_user_id, account.access_token),
            fetchInstagramMedia(account.access_token, 10, account.ig_user_id),
          ]);

          const totalLikes = posts.reduce((s, p) => s + (p.like_count ?? 0), 0);
          const totalComments = posts.reduce((s, p) => s + (p.comments_count ?? 0), 0);

          return jsonText({
            username: account.username,
            followers_count: account.followers_count,
            insights_available: insights.available,
            metrics: insights.metrics,
            insights_note: insights.note ?? null,
            recent_posts_analyzed: posts.length,
            recent_total_likes: totalLikes,
            recent_total_comments: totalComments,
            follower_activity_available: false,
            posting_time_guidance: {
              label: "SUGGESTIONS TO TEST (NOT FACTS)",
              note: "Live hourly follower activity data is not available from this endpoint. Treat these times as starting suggestions to test and measure over 2-4 weeks.",
              suggested_windows: ["9:00 AM", "12:30 PM", "6:00 PM"],
            },
          });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to load insights.");
        }
      }
    );

    // 4. save_calendar
    server.registerTool(
      "save_calendar",
      {
        description:
          "Save a 30-day Instagram content calendar to the user's dashboard. Never promise income; label posting times as suggestions when follower activity data is unavailable.",
        inputSchema: z.object({
          niche: z.string().describe("User's niche or industry"),
          offer: z.string().describe("What the user sells or promotes"),
          items: z.array(CalendarDaySchema).min(1).max(31).describe("Array of up to 30 calendar days"),
        }),
      },
      async ({ niche, offer, items }) => {
        try {
          if (!userId) throw new Error("Unauthorized");
          const admin = createAdminClient();
          const { error } = await admin.from("content_calendars").upsert(
            {
              user_id: userId,
              niche,
              offer,
              items,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );
          if (error) throw new Error(error.message);

          return jsonText({
            saved: true,
            days_saved: items.length,
            niche,
            offer,
            message: "Calendar saved. The user can view and edit it on their /calendar page.",
          });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to save calendar.");
        }
      }
    );

    // 5. get_calendar
    server.registerTool(
      "get_calendar",
      {
        description: "Get the user's saved 30-day Instagram content calendar.",
        inputSchema: z.object({}),
      },
      async () => {
        try {
          if (!userId) throw new Error("Unauthorized");
          const admin = createAdminClient();
          const { data, error } = await admin
            .from("content_calendars")
            .select("niche, offer, items, updated_at")
            .eq("user_id", userId)
            .maybeSingle();

          if (error) throw new Error(error.message);
          if (!data) {
            return jsonText({ exists: false, items: [] });
          }
          return jsonText({ exists: true, ...data });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to load calendar.");
        }
      }
    );

    // 6. publish_post (server-enforced draft -> confirm)
    server.registerTool(
      "publish_post",
      {
        description:
          "Publish a photo post to Instagram. Server-enforced approval: first call without confirm_draft_id creates a draft and returns draft_id; only after the user explicitly confirms, call again with confirm_draft_id to publish.",
        inputSchema: z.object({
          image_url: z.string().url().optional().describe("Public HTTPS URL of the image (e.g. from Supabase Storage)"),
          caption: z.string().optional().describe("Post caption and hashtags"),
          confirm_draft_id: z
            .string()
            .uuid()
            .optional()
            .describe("Draft ID returned by the first call, supplied only after the user confirms."),
        }),
      },
      async ({ image_url, caption, confirm_draft_id }) => {
        try {
          const account = await requireInstagram();
          const admin = createAdminClient();

          if (!confirm_draft_id) {
            if (!image_url) {
              return errorText("Provide image_url and caption to create a publish draft.");
            }
            const { data: draft, error } = await admin
              .from("pending_actions")
              .insert({
                user_id: account.user_id,
                action_type: "publish_post",
                payload: { image_url, caption: caption ?? "" },
                status: "pending",
              })
              .select("id")
              .single();
            if (error || !draft) throw new Error(error?.message || "Failed to create draft.");

            return jsonText({
              status: "DRAFT_PENDING_APPROVAL",
              draft_id: draft.id,
              preview: { image_url, caption: caption ?? "" },
              instruction:
                "Show this preview to the user and ask for explicit confirmation. Only after they confirm, call publish_post again with confirm_draft_id.",
            });
          }

          const { data: draft, error: fetchErr } = await admin
            .from("pending_actions")
            .select("*")
            .eq("id", confirm_draft_id)
            .eq("user_id", account.user_id)
            .eq("action_type", "publish_post")
            .eq("status", "pending")
            .maybeSingle();

          if (fetchErr || !draft) {
            return errorText("Draft not found, already executed, or does not belong to you.");
          }

          const payload = draft.payload as { image_url: string; caption: string };
          const published = await publishInstagramPhoto(
            account.ig_user_id,
            account.access_token,
            payload.image_url,
            payload.caption
          );

          await admin
            .from("pending_actions")
            .update({
              status: "executed",
              result: published,
              executed_at: new Date().toISOString(),
            })
            .eq("id", draft.id);

          return jsonText({ status: "PUBLISHED", media_id: published.id });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to publish post.");
        }
      }
    );

    // 7. publish_reel (server-enforced draft -> confirm)
    server.registerTool(
      "publish_reel",
      {
        description:
          "Publish a Reel video to Instagram. Server-enforced approval: first call without confirm_draft_id creates a draft; only after the user confirms, call again with confirm_draft_id to publish.",
        inputSchema: z.object({
          video_url: z.string().url().optional().describe("Public HTTPS URL of the MP4/MOV video"),
          caption: z.string().optional().describe("Reel caption"),
          share_to_feed: z.boolean().default(true).describe("Whether to also show the Reel on the main profile grid"),
          confirm_draft_id: z
            .string()
            .uuid()
            .optional()
            .describe("Draft ID returned by the first call, supplied only after user confirmation."),
        }),
      },
      async ({ video_url, caption, share_to_feed, confirm_draft_id }) => {
        try {
          const account = await requireInstagram();
          const admin = createAdminClient();

          if (!confirm_draft_id) {
            if (!video_url) {
              return errorText("Provide video_url and caption to create a Reel draft.");
            }
            const { data: draft, error } = await admin
              .from("pending_actions")
              .insert({
                user_id: account.user_id,
                action_type: "publish_reel",
                payload: {
                  video_url,
                  caption: caption ?? "",
                  share_to_feed,
                },
                status: "pending",
              })
              .select("id")
              .single();
            if (error || !draft) throw new Error(error?.message || "Failed to create Reel draft.");

            return jsonText({
              status: "DRAFT_PENDING_APPROVAL",
              draft_id: draft.id,
              preview: { video_url, caption: caption ?? "", share_to_feed },
              instruction:
                "Show this Reel preview to the user and ask for explicit confirmation. Only after they confirm, call publish_reel again with confirm_draft_id.",
            });
          }

          const { data: draft, error: fetchErr } = await admin
            .from("pending_actions")
            .select("*")
            .eq("id", confirm_draft_id)
            .eq("user_id", account.user_id)
            .eq("action_type", "publish_reel")
            .eq("status", "pending")
            .maybeSingle();

          if (fetchErr || !draft) {
            return errorText("Reel draft not found, already executed, or does not belong to you.");
          }

          const payload = draft.payload as {
            video_url: string;
            caption: string;
            share_to_feed?: boolean;
            container_id?: string;
          };
          let published: { id: string };
          try {
            published = await publishInstagramReel(
              account.ig_user_id,
              account.access_token,
              payload.video_url,
              payload.caption,
              payload.share_to_feed ?? true,
              payload.container_id
            );
          } catch (reelErr) {
            const msg = reelErr instanceof Error ? reelErr.message : "";
            const match = msg.match(/Reel container (\d+) is still processing/);
            if (match?.[1]) {
              await admin
                .from("pending_actions")
                .update({
                  payload: { ...payload, container_id: match[1] },
                })
                .eq("id", draft.id);
            }
            throw reelErr;
          }

          await admin
            .from("pending_actions")
            .update({
              status: "executed",
              result: published,
              executed_at: new Date().toISOString(),
            })
            .eq("id", draft.id);

          return jsonText({ status: "PUBLISHED", media_id: published.id });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to publish Reel.");
        }
      }
    );

    // 8. list_comments
    server.registerTool(
      "list_comments",
      {
        description: "List comments on a specific Instagram post/media ID.",
        inputSchema: z.object({
          media_id: z.string().describe("Instagram media ID from list_posts"),
        }),
      },
      async ({ media_id }) => {
        try {
          const account = await requireInstagram();
          const comments = await listInstagramComments(media_id, account.access_token);
          return jsonText({ media_id, count: comments.length, comments });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to list comments.");
        }
      }
    );

    // 9. reply_to_comment (server-enforced draft -> confirm)
    server.registerTool(
      "reply_to_comment",
      {
        description:
          "Reply to an Instagram comment. Server-enforced approval: first call without confirm_draft_id creates a reply draft; only after the user confirms, call again with confirm_draft_id to send.",
        inputSchema: z.object({
          comment_id: z.string().optional().describe("Instagram comment ID from list_comments"),
          message: z.string().optional().describe("Reply text"),
          confirm_draft_id: z
            .string()
            .uuid()
            .optional()
            .describe("Draft ID returned by the first call, supplied only after user confirmation."),
        }),
      },
      async ({ comment_id, message, confirm_draft_id }) => {
        try {
          const account = await requireInstagram();
          const admin = createAdminClient();

          if (!confirm_draft_id) {
            if (!comment_id || !message) {
              return errorText("Provide comment_id and message to create a reply draft.");
            }
            const { data: draft, error } = await admin
              .from("pending_actions")
              .insert({
                user_id: account.user_id,
                action_type: "reply_to_comment",
                payload: { comment_id, message },
                status: "pending",
              })
              .select("id")
              .single();
            if (error || !draft) throw new Error(error?.message || "Failed to create reply draft.");

            return jsonText({
              status: "DRAFT_PENDING_APPROVAL",
              draft_id: draft.id,
              preview: { comment_id, message },
              instruction:
                "Show this reply preview to the user and ask for explicit confirmation. Only after they confirm, call reply_to_comment again with confirm_draft_id.",
            });
          }

          const { data: draft, error: fetchErr } = await admin
            .from("pending_actions")
            .select("*")
            .eq("id", confirm_draft_id)
            .eq("user_id", account.user_id)
            .eq("action_type", "reply_to_comment")
            .eq("status", "pending")
            .maybeSingle();

          if (fetchErr || !draft) {
            return errorText("Reply draft not found, already executed, or does not belong to you.");
          }

          const payload = draft.payload as { comment_id: string; message: string };
          const sent = await replyToInstagramComment(
            payload.comment_id,
            account.access_token,
            payload.message
          );

          await admin
            .from("pending_actions")
            .update({
              status: "executed",
              result: sent,
              executed_at: new Date().toISOString(),
            })
            .eq("id", draft.id);

          return jsonText({ status: "REPLIED", reply_id: sent.id });
        } catch (err) {
          return errorText(err instanceof Error ? err.message : "Failed to reply to comment.");
        }
      }
    );

    return server;
  },
  { legacy: "stateless" }
);
