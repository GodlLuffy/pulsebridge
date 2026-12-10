-- Phase 4: OAuth 2.1 Server (DCR + CIMD + PKCE + Tokens) for Claude Web/App
-- Run this in Supabase Dashboard -> SQL Editor

create table if not exists public.oauth_clients (
  client_id text primary key,
  client_name text not null,
  redirect_uris text[] not null default '{}',
  grant_types text[] not null default '{authorization_code,refresh_token}',
  token_endpoint_auth_method text not null default 'none',
  created_at timestamptz not null default now()
);

alter table public.oauth_clients enable row level security;

create table if not exists public.oauth_codes (
  code_hash text primary key,
  client_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  redirect_uri text not null,
  code_challenge text not null,
  code_challenge_method text not null default 'S256',
  scope text not null default 'mcp',
  resource text,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.oauth_codes enable row level security;

create table if not exists public.oauth_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  access_token_hash text not null unique,
  refresh_token_hash text not null unique,
  scope text not null default 'mcp',
  resource text,
  access_expires_at timestamptz not null,
  refresh_expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.oauth_tokens enable row level security;
