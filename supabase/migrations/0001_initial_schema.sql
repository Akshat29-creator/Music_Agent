-- CueClub Initial Schema & Row-Level Security Policies
create extension if not exists "pgcrypto";

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  artist text not null,
  year int not null,
  lang text not null,
  moods text[] not null default '{}',
  tags text[] not null default '{}',
  bpm numeric,
  camelot_key text,
  energy int not null check (energy between 1 and 10),
  yt_id text not null,
  alt_yt_ids text[] not null default '{}',
  embeddable boolean not null default true,
  version_label text check (version_label in ('OG', 'New') or version_label is null),
  duration_sec int not null default 210,
  created_at timestamptz not null default now()
);

create index if not exists idx_tracks_lang on public.tracks (lang);
create index if not exists idx_tracks_energy on public.tracks (energy);
create index if not exists idx_tracks_moods_gin on public.tracks using gin (moods);
create index if not exists idx_tracks_tags_gin on public.tracks using gin (tags);

create table if not exists public.hooks (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks (id) on delete cascade,
  start_sec numeric not null check (start_sec >= 0),
  end_sec numeric not null check (end_sec > start_sec),
  source text not null check (source in ('manual', 'curated', 'telemetry', 'llm_guess', 'fallback')),
  confidence numeric not null check (confidence >= 0 and confidence <= 1),
  status text not null check (status in ('verified', 'unverified')),
  version int not null default 1 check (version >= 1),
  created_at timestamptz not null default now()
);

create index if not exists idx_hooks_track_id on public.hooks (track_id);

create table if not exists public.telemetry (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks (id) on delete cascade,
  session_id uuid not null,
  event text not null check (event in ('play_start', 'skip', 'replay', 'fire', 'listen_through')),
  at_sec numeric not null default 0,
  ts timestamptz not null default now()
);

create index if not exists idx_telemetry_track_ts on public.telemetry (track_id, ts desc);

create table if not exists public.sets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  lane text not null,
  owner_id uuid references auth.users (id) on delete set null,
  plan_json jsonb not null default '{}'::jsonb,
  share_slug text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.sets (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  guest_name text not null default 'Guest',
  dedication text,
  votes int not null default 1,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'played')),
  created_at timestamptz not null default now()
);

create index if not exists idx_requests_set_status on public.requests (set_id, status);

-- Enable Row-Level Security on every table
alter table public.tracks enable row level security;
alter table public.hooks enable row level security;
alter table public.telemetry enable row level security;
alter table public.sets enable row level security;
alter table public.requests enable row level security;

-- tracks: public read, authenticated/service write
create policy "tracks_public_read" on public.tracks for select using (true);
create policy "tracks_auth_write" on public.tracks for all using (auth.role() in ('authenticated', 'service_role'));

-- hooks: public read, authenticated/service write
create policy "hooks_public_read" on public.hooks for select using (true);
create policy "hooks_auth_write" on public.hooks for all using (auth.role() in ('authenticated', 'service_role'));

-- telemetry: anonymous insert allowed (no PII), read restricted to service_role
create policy "telemetry_anon_insert" on public.telemetry for insert with check (true);
create policy "telemetry_service_read" on public.telemetry for select using (auth.role() = 'service_role');

-- sets: public read by share_slug, owner write
create policy "sets_public_read" on public.sets for select using (true);
create policy "sets_owner_insert" on public.sets for insert with check (auth.uid() = owner_id or owner_id is null);
create policy "sets_owner_update" on public.sets for update using (auth.uid() = owner_id or auth.role() = 'service_role');

-- requests: public read/insert for crowd mode, owner/service moderation
create policy "requests_public_read" on public.requests for select using (true);
create policy "requests_public_insert" on public.requests for insert with check (true);
create policy "requests_moderate_update" on public.requests for update using (
  auth.role() = 'service_role' or exists (
    select 1 from public.sets s where s.id = set_id and s.owner_id = auth.uid()
  )
);
