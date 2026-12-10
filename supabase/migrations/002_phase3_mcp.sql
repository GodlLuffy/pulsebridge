-- Phase 3: API Keys, Rate Limits, Content Calendars, and Approval Drafts
-- Run this in Supabase Dashboard -> SQL Editor

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.api_keys enable row level security;

drop policy if exists "Users can manage own api keys" on public.api_keys;
create policy "Users can manage own api keys"
  on public.api_keys
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.content_calendars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  niche text,
  offer text,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

alter table public.content_calendars enable row level security;

drop policy if exists "Users can manage own calendar" on public.content_calendars;
create policy "Users can manage own calendar"
  on public.content_calendars
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.pending_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null check (action_type in ('publish_post', 'publish_reel', 'reply_to_comment')),
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'executed', 'cancelled')),
  result jsonb,
  created_at timestamptz not null default now(),
  executed_at timestamptz
);

alter table public.pending_actions enable row level security;

drop policy if exists "Users can view own pending actions" on public.pending_actions;
create policy "Users can view own pending actions"
  on public.pending_actions
  for select
  using (auth.uid() = user_id);

create table if not exists public.mcp_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  window_minute timestamptz not null,
  request_count integer not null default 1,
  primary key (user_id, window_minute)
);

alter table public.mcp_rate_limits enable row level security;
