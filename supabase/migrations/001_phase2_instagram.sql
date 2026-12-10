-- Phase 2: Instagram Accounts + Supabase Storage bucket for media uploads
-- Run this in Supabase Dashboard -> SQL Editor

create table if not exists public.instagram_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ig_user_id text not null,
  username text not null,
  name text,
  account_type text,
  profile_picture_url text,
  followers_count integer default 0,
  follows_count integer default 0,
  media_count integer default 0,
  encrypted_access_token text not null,
  token_expires_at timestamptz not null,
  scopes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

alter table public.instagram_accounts enable row level security;

-- Users can only read/delete their own connected Instagram row (tokens are only written/refreshed by server)
drop policy if exists "Users can view own instagram account" on public.instagram_accounts;
create policy "Users can view own instagram account"
  on public.instagram_accounts
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own instagram account" on public.instagram_accounts;
create policy "Users can delete own instagram account"
  on public.instagram_accounts
  for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own instagram account" on public.instagram_accounts;
create policy "Users can insert own instagram account"
  on public.instagram_accounts
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own instagram account" on public.instagram_accounts;
create policy "Users can update own instagram account"
  on public.instagram_accounts
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Public Storage bucket so Instagram Graph API can fetch uploaded photos/videos by URL
insert into storage.buckets (id, name, public)
values ('instagram-media', 'instagram-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for instagram-media" on storage.objects;
create policy "Public read access for instagram-media"
  on storage.objects
  for select
  using (bucket_id = 'instagram-media');

drop policy if exists "Authenticated users upload to own folder" on storage.objects;
create policy "Authenticated users upload to own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'instagram-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users delete own uploads" on storage.objects;
create policy "Authenticated users delete own uploads"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'instagram-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
