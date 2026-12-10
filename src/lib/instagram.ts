const IG_GRAPH_BASE = "https://graph.instagram.com/v24.0";
const FB_GRAPH_BASE = "https://graph.facebook.com/v24.0";

export const INSTAGRAM_SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_insights",
  "instagram_business_content_publish",
  "instagram_business_manage_comments",
] as const;

export function isUnifiedLogin() {
  return Boolean(process.env.INSTAGRAM_CONFIG_ID?.trim());
}

function getGraphBase() {
  return isUnifiedLogin() ? FB_GRAPH_BASE : IG_GRAPH_BASE;
}

export function isInstagramConfigured() {
  return Boolean(
    process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET
  );
}

export function getInstagramRedirectUri(origin?: string) {
  const base = (
    (origin && !origin.includes("localhost") ? origin : null) ||
    process.env.NEXT_PUBLIC_APP_URL ||
    origin ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  return `${base}/api/instagram/callback`;
}

export function buildInstagramAuthUrl(state: string, redirectUri: string) {
  const clientId = process.env.INSTAGRAM_APP_ID;
  if (!clientId) {
    throw new Error("INSTAGRAM_APP_ID is not configured.");
  }

  const configId = process.env.INSTAGRAM_CONFIG_ID?.trim();
  if (configId) {
    // Meta Unified Login (Facebook Login for Business with Configuration ID)
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      config_id: configId,
      response_type: "code",
      override_default_response_type: "true",
      state,
    });
    return `https://www.facebook.com/v24.0/dialog/oauth?${params.toString()}`;
  }

  // Legacy standalone Instagram Login
  const params = new URLSearchParams({
    enable_fb_login: "0",
    force_authentication: "1",
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: INSTAGRAM_SCOPES.join(","),
    state,
  });

  return `https://www.instagram.com/oauth/authorize?${params.toString()}`;
}

export async function exchangeCodeForShortToken(
  code: string,
  redirectUri: string
): Promise<{ access_token: string; user_id: string }> {
  const clientId = process.env.INSTAGRAM_APP_ID;
  const clientSecret = process.env.INSTAGRAM_APP_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET are required.");
  }

  if (isUnifiedLogin()) {
    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    });
    const res = await fetch(
      `${FB_GRAPH_BASE}/oauth/access_token?${params.toString()}`
    );
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      throw new Error(
        data.error?.message || "Failed to exchange Unified Login OAuth code."
      );
    }
    return { access_token: data.access_token, user_id: "" };
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
    code,
  });

  const res = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error_message || data.error?.message || "Failed to exchange OAuth code."
    );
  }

  return {
    access_token: data.access_token,
    user_id: String(data.user_id),
  };
}

export async function exchangeForLongLivedToken(shortToken: string): Promise<{
  access_token: string;
  expires_in: number;
}> {
  const clientSecret = process.env.INSTAGRAM_APP_SECRET;
  const clientId = process.env.INSTAGRAM_APP_ID;
  if (!clientSecret || !clientId) {
    throw new Error("INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET are required.");
  }

  if (isUnifiedLogin()) {
    const params = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: clientId,
      client_secret: clientSecret,
      fb_exchange_token: shortToken,
    });
    const res = await fetch(
      `${FB_GRAPH_BASE}/oauth/access_token?${params.toString()}`
    );
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      // Business Integration tokens may already be non-expiring/long-lived
      return { access_token: shortToken, expires_in: 5184000 };
    }
    return {
      access_token: data.access_token,
      expires_in: Number(data.expires_in ?? 5184000),
    };
  }

  const params = new URLSearchParams({
    grant_type: "ig_exchange_token",
    client_secret: clientSecret,
    access_token: shortToken,
  });

  const res = await fetch(
    `https://graph.instagram.com/access_token?${params.toString()}`
  );
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error?.message || "Failed to exchange for long-lived Instagram token."
    );
  }

  return {
    access_token: data.access_token,
    expires_in: Number(data.expires_in ?? 5184000),
  };
}

export async function refreshLongLivedToken(longToken: string): Promise<{
  access_token: string;
  expires_in: number;
}> {
  if (isUnifiedLogin()) {
    return exchangeForLongLivedToken(longToken);
  }

  const params = new URLSearchParams({
    grant_type: "ig_refresh_token",
    access_token: longToken,
  });

  const res = await fetch(
    `https://graph.instagram.com/refresh_access_token?${params.toString()}`
  );
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error?.message || "Failed to refresh Instagram token."
    );
  }

  return {
    access_token: data.access_token,
    expires_in: Number(data.expires_in ?? 5184000),
  };
}

export interface InstagramProfile {
  user_id: string;
  username: string;
  name?: string;
  account_type?: string;
  profile_picture_url?: string;
  followers_count?: number;
  follows_count?: number;
  media_count?: number;
}

export async function fetchInstagramProfile(
  accessToken: string,
  igUserId?: string
): Promise<InstagramProfile> {
  if (isUnifiedLogin()) {
    if (igUserId) {
      const fields =
        "id,username,name,profile_picture_url,followers_count,follows_count,media_count";
      const url = `${FB_GRAPH_BASE}/${encodeURIComponent(
        igUserId
      )}?fields=${fields}&access_token=${encodeURIComponent(accessToken)}`;
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.username) {
        return {
          ...data,
          user_id: String(data.id),
          account_type: "BUSINESS",
        };
      }
    }

    // 1. Unified Login (SUAT): check debug_token granular_scopes for the selected Instagram target_ids
    let debugSummary = "debug_token not run";
    const appId = process.env.INSTAGRAM_APP_ID;
    const appSecret = process.env.INSTAGRAM_APP_SECRET;
    if (appId && appSecret) {
      const debugUrl = `${FB_GRAPH_BASE}/debug_token?input_token=${encodeURIComponent(
        accessToken
      )}&access_token=${encodeURIComponent(`${appId}|${appSecret}`)}`;
      const debugRes = await fetch(debugUrl, { cache: "no-store" });
      const debugData = await debugRes.json();
      const granularScopes: Array<{ scope?: string; target_ids?: string[] }> =
        debugData?.data?.granular_scopes ?? [];
      debugSummary = debugRes.ok
        ? `scopes=${JSON.stringify(granularScopes)}`
        : `debug_err=${debugData?.error?.message || debugRes.status}`;

      for (const g of granularScopes) {
        if (!g.scope?.includes("instagram") || !Array.isArray(g.target_ids)) continue;
        for (const targetId of g.target_ids) {
          const fields =
            "id,username,name,profile_picture_url,followers_count,follows_count,media_count";
          const igUrl = `${FB_GRAPH_BASE}/${encodeURIComponent(
            targetId
          )}?fields=${fields}&access_token=${encodeURIComponent(accessToken)}`;
          const igRes = await fetch(igUrl, { cache: "no-store" });
          const igData = await igRes.json();
          if (igRes.ok && igData.username) {
            return {
              user_id: String(igData.id ?? targetId),
              username: igData.username,
              name: igData.name,
              account_type: "BUSINESS",
              profile_picture_url: igData.profile_picture_url,
              followers_count: igData.followers_count,
              follows_count: igData.follows_count,
              media_count: igData.media_count,
            };
          }
          if (igData?.error?.message) {
            throw new Error(`Instagram Graph error for ${targetId}: ${igData.error.message}`);
          }
        }
      }

      // Check if business_management has a Business Portfolio ID with owned_instagram_accounts
      const bizScope = granularScopes.find(
        (g) =>
          g.scope === "business_management" &&
          Array.isArray(g.target_ids) &&
          g.target_ids.length > 0
      );
      for (const bizId of bizScope?.target_ids ?? []) {
        const ownedUrl = `${FB_GRAPH_BASE}/${encodeURIComponent(
          bizId
        )}/owned_instagram_accounts?fields=id,username,name,profile_picture_url,followers_count,follows_count,media_count&access_token=${encodeURIComponent(
          accessToken
        )}`;
        const ownedRes = await fetch(ownedUrl, { cache: "no-store" });
        const ownedData = await ownedRes.json();
        const ig = Array.isArray(ownedData.data) ? ownedData.data[0] : null;
        if (ig?.username) {
          return {
            user_id: String(ig.id),
            username: ig.username,
            name: ig.name,
            account_type: "BUSINESS",
            profile_picture_url: ig.profile_picture_url,
            followers_count: ig.followers_count,
            follows_count: ig.follows_count,
            media_count: ig.media_count,
          };
        }
      }
    }

    // 2. Try /me/assigned_instagram_accounts (SUAT)
    const assignedRes = await fetch(
      `${FB_GRAPH_BASE}/me/assigned_instagram_accounts?fields=id,username,name,profile_picture_url,followers_count,follows_count,media_count&access_token=${encodeURIComponent(
        accessToken
      )}`,
      { cache: "no-store" }
    );
    const assignedData = await assignedRes.json();
    const assignedIg = Array.isArray(assignedData.data) ? assignedData.data[0] : null;
    if (assignedIg?.username) {
      return {
        user_id: String(assignedIg.id),
        username: assignedIg.username,
        name: assignedIg.name,
        account_type: "BUSINESS",
        profile_picture_url: assignedIg.profile_picture_url,
        followers_count: assignedIg.followers_count,
        follows_count: assignedIg.follows_count,
        media_count: assignedIg.media_count,
      };
    }

    // 3. Fallback: check Facebook Pages linked to an Instagram Business Account
    const accountsUrl = `${FB_GRAPH_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count}&access_token=${encodeURIComponent(
      accessToken
    )}`;
    const res = await fetch(accountsUrl, { cache: "no-store" });
    const data = await res.json();
    const pages = Array.isArray(data.data) ? data.data : [];
    const match = pages.find(
      (p: { instagram_business_account?: { id?: string } }) =>
        p.instagram_business_account?.id
    );
    if (!match?.instagram_business_account) {
      throw new Error(
        data.error?.message ||
          `No Instagram account found (${debugSummary}; assigned=${JSON.stringify(assignedData?.error?.message || assignedData?.data?.length || 0)})`
      );
    }
    const ig = match.instagram_business_account;
    return {
      user_id: String(ig.id),
      username: ig.username,
      name: ig.name,
      account_type: "BUSINESS",
      profile_picture_url: ig.profile_picture_url,
      followers_count: ig.followers_count,
      follows_count: ig.follows_count,
      media_count: ig.media_count,
    };
  }

  const fields =
    "user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count";
  const url = `${IG_GRAPH_BASE}/me?fields=${fields}&access_token=${encodeURIComponent(
    accessToken
  )}`;
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.username) {
    throw new Error(data.error?.message || "Failed to load Instagram profile.");
  }
  return {
    ...data,
    user_id: String(data.user_id ?? data.id),
  };
}

export interface InstagramMediaItem {
  id: string;
  caption?: string;
  media_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
  like_count?: number;
  comments_count?: number;
}

export async function fetchInstagramMedia(
  accessToken: string,
  limit = 12,
  igUserId?: string
): Promise<InstagramMediaItem[]> {
  const fields =
    "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count";
  const target = isUnifiedLogin() && igUserId ? encodeURIComponent(igUserId) : "me";
  const url = `${getGraphBase()}/${target}/media?fields=${fields}&limit=${limit}&access_token=${encodeURIComponent(
    accessToken
  )}`;
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Failed to load Instagram media.");
  }
  return Array.isArray(data.data) ? data.data : [];
}

export async function fetchInstagramInsights(
  igUserId: string,
  accessToken: string
): Promise<{
  available: boolean;
  metrics: Record<string, number>;
  note?: string;
}> {
  try {
    const url = `${getGraphBase()}/${encodeURIComponent(
      igUserId
    )}/insights?metric=reach,profile_views,accounts_engaged&period=day&access_token=${encodeURIComponent(
      accessToken
    )}`;
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !Array.isArray(data.data)) {
      return {
        available: false,
        metrics: {},
        note:
          data.error?.message ||
          "Insights unavailable (Meta requires a Professional account with sufficient activity).",
      };
    }

    const metrics: Record<string, number> = {};
    for (const item of data.data) {
      const val = item?.values?.[0]?.value;
      if (typeof val === "number") {
        metrics[item.name] = val;
      }
    }
    return { available: true, metrics };
  } catch {
    return {
      available: false,
      metrics: {},
      note: "Could not reach Instagram Insights API.",
    };
  }
}

export async function publishInstagramPhoto(
  igUserId: string,
  accessToken: string,
  imageUrl: string,
  caption: string
): Promise<{ id: string }> {
  const base = getGraphBase();
  const createRes = await fetch(
    `${base}/${encodeURIComponent(igUserId)}/media`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        image_url: imageUrl,
        caption,
        access_token: accessToken,
      }).toString(),
    }
  );
  const created = await createRes.json();
  if (!createRes.ok || !created.id) {
    throw new Error(created.error?.message || "Failed to create media container.");
  }

  const containerId = String(created.id);

  // Wait for Instagram to finish downloading & processing the image container
  for (let i = 0; i < 6; i++) {
    const statusRes = await fetch(
      `${base}/${encodeURIComponent(
        containerId
      )}?fields=status_code&access_token=${encodeURIComponent(accessToken)}`
    );
    const statusData = await statusRes.json();
    if (statusData.status_code === "FINISHED") break;
    if (statusData.status_code === "ERROR") {
      throw new Error("Instagram failed to process the image.");
    }
    await new Promise((r) => setTimeout(r, 2000));
  }

  const pubRes = await fetch(
    `${base}/${encodeURIComponent(igUserId)}/media_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        creation_id: containerId,
        access_token: accessToken,
      }).toString(),
    }
  );
  const published = await pubRes.json();
  if (!pubRes.ok || !published.id) {
    throw new Error(published.error?.message || "Failed to publish post.");
  }

  return { id: String(published.id) };
}

export async function publishInstagramReel(
  igUserId: string,
  accessToken: string,
  videoUrl: string,
  caption: string,
  shareToFeed = true,
  existingContainerId?: string
): Promise<{ id: string }> {
  const base = getGraphBase();
  let containerId = existingContainerId;

  if (!containerId) {
    const createRes = await fetch(
      `${base}/${encodeURIComponent(igUserId)}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          media_type: "REELS",
          video_url: videoUrl,
          caption,
          share_to_feed: String(shareToFeed),
          access_token: accessToken,
        }).toString(),
      }
    );
    const created = await createRes.json();
    if (!createRes.ok || !created.id) {
      throw new Error(created.error?.message || "Failed to create Reel container.");
    }
    containerId = String(created.id);
  }

  let finished = false;
  for (let i = 0; i < 15; i++) {
    const statusRes = await fetch(
      `${base}/${encodeURIComponent(
        containerId
      )}?fields=status_code&access_token=${encodeURIComponent(accessToken)}`
    );
    const statusData = await statusRes.json();
    if (statusData.status_code === "FINISHED") {
      finished = true;
      break;
    }
    if (statusData.status_code === "ERROR") {
      throw new Error("Instagram failed to process the Reel video.");
    }
    await new Promise((r) => setTimeout(r, 3000));
  }

  if (!finished) {
    throw new Error(
      `Reel container ${containerId} is still processing on Instagram. Please retry in a few seconds.`
    );
  }

  const pubRes = await fetch(
    `${base}/${encodeURIComponent(igUserId)}/media_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        creation_id: containerId,
        access_token: accessToken,
      }).toString(),
    }
  );
  const published = await pubRes.json();
  if (!pubRes.ok || !published.id) {
    throw new Error(published.error?.message || "Failed to publish Reel.");
  }

  return { id: String(published.id) };
}

export async function listInstagramComments(
  mediaId: string,
  accessToken: string
) {
  const url = `${getGraphBase()}/${encodeURIComponent(
    mediaId
  )}/comments?fields=id,text,username,timestamp,like_count&access_token=${encodeURIComponent(
    accessToken
  )}`;
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Failed to list comments.");
  }
  return Array.isArray(data.data) ? data.data : [];
}

export async function replyToInstagramComment(
  commentId: string,
  accessToken: string,
  message: string
): Promise<{ id: string }> {
  const res = await fetch(
    `${getGraphBase()}/${encodeURIComponent(commentId)}/replies`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        message,
        access_token: accessToken,
      }).toString(),
    }
  );
  const data = await res.json();
  if (!res.ok || !data.id) {
    throw new Error(data.error?.message || "Failed to reply to comment.");
  }
  return { id: String(data.id) };
}
