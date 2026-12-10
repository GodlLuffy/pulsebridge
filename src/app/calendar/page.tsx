import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CalendarClient, type CalendarDayItem } from "@/components/CalendarClient";

export default async function CalendarPage() {
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/calendar");
  }

  const { data } = await supabase
    .from("content_calendars")
    .select("niche, offer, items, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const initial = {
    niche: (data?.niche as string) ?? "",
    offer: (data?.offer as string) ?? "",
    items: Array.isArray(data?.items) ? (data.items as CalendarDayItem[]) : [],
    updated_at: (data?.updated_at as string | null) ?? null,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          30-Day Content Calendar
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View and edit your 30-day Instagram growth plan saved by Claude or
          Antigravity.
        </p>
      </div>

      <CalendarClient initial={initial} />
    </div>
  );
}
