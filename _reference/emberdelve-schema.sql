-- emberdelve-schema.sql
-- Run in the Supabase SQL Editor (project zcfidrjkpobpetxqmjiy). Safe to
-- re-run. Emberdelve (JulianFearne/emberdelve, served at /emberdelve/) works
-- without these tables; once they exist it starts using them:
--
--   emberdelve_runs      the build behind each score, so tapping a name on a
--                        family board shows the boons that run took and its
--                        seed to replay
--   emberdelve_progress  each person's Chandlery (Wax, upgrades, unlocks),
--                        so progress follows them from phone to tablet
--
-- Assumes the existing public.is_approved() and public.is_admin() helpers,
-- as game-scores-schema.sql does.

create table if not exists public.emberdelve_runs (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  board        text not null check (char_length(board) <= 40),
  score        integer not null check (score >= 0),
  seed         text not null check (char_length(seed) <= 12),
  mode         text not null check (char_length(mode) <= 12),
  candle       text check (char_length(candle) <= 20),
  weapon       text check (char_length(weapon) <= 20),
  room         integer not null default 0,
  boons        jsonb not null default '{}'::jsonb,
  relics       jsonb not null default '[]'::jsonb
);

create index if not exists emberdelve_runs_lookup_idx
  on public.emberdelve_runs (user_id, board, score);

alter table public.emberdelve_runs enable row level security;

drop policy if exists "emberdelve runs readable by approved" on public.emberdelve_runs;
create policy "emberdelve runs readable by approved"
  on public.emberdelve_runs for select to authenticated
  using (is_approved());

drop policy if exists "emberdelve runs insert own" on public.emberdelve_runs;
create policy "emberdelve runs insert own"
  on public.emberdelve_runs for insert to authenticated
  with check (is_approved() and user_id = auth.uid());

drop policy if exists "emberdelve runs delete own or admin" on public.emberdelve_runs;
create policy "emberdelve runs delete own or admin"
  on public.emberdelve_runs for delete to authenticated
  using (user_id = auth.uid() or is_admin());

create table if not exists public.emberdelve_progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  meta       jsonb not null,
  updated_at timestamptz not null default now(),
  check (pg_column_size(meta) < 65536)
);

alter table public.emberdelve_progress enable row level security;

-- Your own progress only.
drop policy if exists "emberdelve progress own read" on public.emberdelve_progress;
create policy "emberdelve progress own read"
  on public.emberdelve_progress for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "emberdelve progress own insert" on public.emberdelve_progress;
create policy "emberdelve progress own insert"
  on public.emberdelve_progress for insert to authenticated
  with check (is_approved() and user_id = auth.uid());

drop policy if exists "emberdelve progress own update" on public.emberdelve_progress;
create policy "emberdelve progress own update"
  on public.emberdelve_progress for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
