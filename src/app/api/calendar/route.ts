import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("content_calendars")
    .select("niche, offer, items, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    calendar: data ?? { niche: "", offer: "", items: [], updated_at: null },
  });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    niche?: string;
    offer?: string;
    items?: unknown[];
  } | null;

  if (!body || !Array.isArray(body.items)) {
    return NextResponse.json({ error: "Invalid calendar payload" }, { status: 400 });
  }

  const { error } = await supabase.from("content_calendars").upsert(
    {
      user_id: user.id,
      niche: typeof body.niche === "string" ? body.niche : "",
      offer: typeof body.offer === "string" ? body.offer : "",
      items: body.items.slice(0, 31),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ saved: true });
}
