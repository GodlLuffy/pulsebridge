# Launch, Costs & Meta App Review Guide

This guide covers everything you need before opening **PulseBridge** (or your final brand name) to paying users.

---

## 1. Monthly Costs Before You Launch or Charge Anyone

| Service | Free Tier (Testing Only) | Paid Tier (Commercial Launch) | Why You Need Paid |
| :--- | :--- | :--- | :--- |
| **Vercel** | Hobby (\$0/mo) — **non-commercial use only** | **Pro (\$20/mo per seat)** | Vercel Hobby terms forbid commercial SaaS apps; Pro also gives higher limits & commercial rights. |
| **Supabase** | Free (\$0/mo) — pauses after 7 days of inactivity | **Pro (\$25/mo)** | Never pauses, 8 GB database, 100 GB Storage, daily backups. |
| **Custom Domain** *(optional)* | `*.vercel.app` (\$0) | **~\$10–\$15/year** | Looks professional to users and Meta App Review. |
| **Meta Developer API** | \$0 | \$0 | Meta Graph API access is free. |

**Minimum monthly cost to launch commercially:** **~\$45/month** (Vercel Pro \$20 + Supabase Pro \$25).

---

## 2. Pre-Launch Security Checklist

Before inviting real customers:
1. **Rotate development secrets** that appeared in screenshots or chat during setup:
   - In **Supabase → Project Settings → API Keys**, create a **+ New secret key**, update `SUPABASE_SERVICE_ROLE_KEY` in Vercel, and delete the old secret key.
   - In **Meta → App settings → Basic**, reset your **App secret** if needed and update `INSTAGRAM_APP_SECRET` in Vercel.
   - In **`/connect-ai`**, delete any test `pb_live_...` API keys used during setup.
2. **Verify Production URLs:**
   - Set `NEXT_PUBLIC_APP_URL` in Vercel to your final HTTPS domain (e.g. `https://yourdomain.com`).
   - Add `https://yourdomain.com/**` in **Supabase → Authentication → URL Configuration → Redirect URLs**.
   - Add `https://yourdomain.com/api/instagram/callback` in **Meta → Facebook Login for Business → Settings → Valid OAuth Redirect URIs** AND in **Unified Login → Redirect URL**.
3. **Verify Scheduled Token Refresh:**
   - `vercel.json` runs `/api/cron/refresh-tokens` daily at `03:00 UTC` using `CRON_SECRET`.
4. **Test Data Deletion:**
   - Test `/delete-data` with a throwaway account to confirm it deletes the user and cascades through `instagram_accounts`, `api_keys`, `content_calendars`, `pending_actions`, and `oauth_tokens`.

---

## 3. Meta App Review Guide (Allow Anyone to Connect)

While your Meta App is **Unpublished**, only your own account / testers can connect Instagram. To let **any public user** connect:

### Step A: Complete App Settings → Basic
In [Meta App Dashboard](https://developers.facebook.com/apps/1476733947879394/settings/basic/):
- **App Icon:** Upload a `1024 × 1024` PNG/JPG logo
- **Privacy Policy URL:** `https://pulsebridge-theta.vercel.app/privacy` *(or your custom domain)*
- **Terms of Service URL:** `https://pulsebridge-theta.vercel.app/terms`
- **User data deletion:** Select **Data deletion instructions URL** → `https://pulsebridge-theta.vercel.app/delete-data`
- **Category:** `Business and pages` (or `Productivity`)

### Step B: Complete Business Verification
In **Meta Business Suite → Security Center** (for your **PulseBridge** Business Portfolio), complete **Business Verification** (required by Meta for Advanced Access to Instagram permissions).

### Step C: Complete Testing Requirements & Record Screencasts
1. Under **Dashboard → Testing**, make sure your API calls have registered in the last 30 days.
2. Record a short, clear **screencast** for each permission you request (`instagram_basic`, `instagram_manage_insights`, `instagram_content_publish`, `instagram_manage_comments`, `pages_show_list`, `pages_read_engagement`, `business_management`) showing:
   - Logging into your website
   - Clicking **Connect Instagram** and approving the Meta OAuth popup
   - Seeing live followers/posts/insights on `/dashboard`
   - Creating a post/reply draft in AI chat and confirming before it publishes
3. Submit for **App Review** with a test account & clear step-by-step reviewer notes.
4. Once approved, click **Publish** in your Meta App Dashboard!
