-- online-games-migration.sql
-- Run in the Supabase SQL Editor (project zcfidrjkpobpetxqmjiy). Safe to
-- re-run, and safe to run before or after the new app goes live.
--
-- 1. rematch_id for the online games that didn't have it, so everyone in a
--    finished game lands in the same rematch.
-- 2. One shared set of tables, play_*, for new online games (Colour Clash,
--    Family Dice, Sketch and Guess, Bingo). `game` says which one a row is
--    for, so the next online game needs no SQL. Moves are free-form JSON, and
--    the app works the table out by replaying them, as with the older games.
--    See src/pages/games/online/onlineGames.js.
-- 3. quiz_questions, the family's own questions for the quiz.
--
-- Assumes your existing public.is_approved() and public.is_admin() helpers
-- exist.

-- ---------- 1. rematches ----------

alter table public.c4_sessions   add column if not exists rematch_id uuid references public.c4_sessions(id) on delete set null;
alter table public.gf_sessions   add column if not exists rematch_id uuid references public.gf_sessions(id) on delete set null;
alter table public.ludo_sessions add column if not exists rematch_id uuid references public.ludo_sessions(id) on delete set null;
alter table public.snl_sessions  add column if not exists rematch_id uuid references public.snl_sessions(id) on delete set null;

-- ---------- 2. shared tables ----------

create table if not exists public.play_sessions (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  game          text not null check (char_length(game) <= 40),
  host_id       uuid not null references auth.users(id) on delete cascade,
  code          text not null,
  status        text not null default 'waiting'
                check (status in ('waiting', 'active', 'finished')),
  num_players   smallint check (num_players between 2 and 8), -- set when the host starts
  winner_seat   smallint check (winner_seat between 0 and 7), -- null + finished = tie or ended early
  seed          bigint not null,                              -- shuffles, cards and words come from this
  settings      jsonb not null default '{}',
  rules_version integer not null default 1,
  rematch_id    uuid references public.play_sessions(id) on delete set null
);

create index if not exists play_sessions_open_code_idx
  on public.play_sessions (game, code)
  where status = 'waiting';

create table if not exists public.play_players (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.play_sessions(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  seat         smallint not null check (seat between 0 and 7),
  joined_at    timestamptz not null default now(),
  unique (session_id, seat),
  unique (session_id, user_id)
);

create index if not exists play_players_user_idx on public.play_players (user_id);

create table if not exists public.play_events (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.play_sessions(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  seat         smallint not null check (seat between 0 and 7),
  event_number integer not null,
  data         jsonb not null check (pg_column_size(data) < 60000),
  created_at   timestamptz not null default now(),
  unique (session_id, event_number) -- protects against a two-write race
);

alter table public.play_sessions enable row level security;
alter table public.play_players  enable row level security;
alter table public.play_events   enable row level security;

-- The current user's seat in this session (null if not a player).
create or replace function public.play_my_seat(sess uuid)
returns smallint
language sql
security definer
stable
set search_path = public
as $$
  select p.seat from public.play_players p
  where p.session_id = sess
    and p.user_id = auth.uid();
$$;

-- Still taking players: waiting, and fewer than 8 seated. (Games with a lower
-- limit check it in the app.)
create or replace function public.play_can_join(sess uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.play_sessions s where s.id = sess and s.status = 'waiting')
     and (select count(*) from public.play_players where session_id = sess) < 8;
$$;

drop policy if exists "play sessions readable by approved" on public.play_sessions;
create policy "play sessions readable by approved"
  on public.play_sessions for select to authenticated
  using (is_approved());

drop policy if exists "play sessions insert own" on public.play_sessions;
create policy "play sessions insert own"
  on public.play_sessions for insert to authenticated
  with check (is_approved() and host_id = auth.uid());

drop policy if exists "play sessions update by player" on public.play_sessions;
create policy "play sessions update by player"
  on public.play_sessions for update to authenticated
  using (is_approved() and play_my_seat(id) is not null)
  with check (is_approved());

drop policy if exists "play players readable by approved" on public.play_players;
create policy "play players readable by approved"
  on public.play_players for select to authenticated
  using (is_approved());

drop policy if exists "play players insert own" on public.play_players;
create policy "play players insert own"
  on public.play_players for insert to authenticated
  with check (is_approved() and user_id = auth.uid() and play_can_join(session_id));

drop policy if exists "play events readable by approved" on public.play_events;
create policy "play events readable by approved"
  on public.play_events for select to authenticated
  using (is_approved());

drop policy if exists "play events insert own" on public.play_events;
create policy "play events insert own"
  on public.play_events for insert to authenticated
  with check (
    is_approved()
    and user_id = auth.uid()
    and seat = play_my_seat(session_id)
  );

-- ---------- 3. family quiz questions ----------

create table if not exists public.quiz_questions (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question   text not null check (char_length(question) between 1 and 200),
  answer     text not null check (char_length(answer) between 1 and 80),
  wrong      text[] not null check (cardinality(wrong) between 1 and 3)
);

alter table public.quiz_questions enable row level security;

drop policy if exists "quiz questions readable by approved" on public.quiz_questions;
create policy "quiz questions readable by approved"
  on public.quiz_questions for select to authenticated
  using (is_approved());

drop policy if exists "quiz questions insert own" on public.quiz_questions;
create policy "quiz questions insert own"
  on public.quiz_questions for insert to authenticated
  with check (is_approved() and user_id = auth.uid());

drop policy if exists "quiz questions delete own or admin" on public.quiz_questions;
create policy "quiz questions delete own or admin"
  on public.quiz_questions for delete to authenticated
  using (user_id = auth.uid() or is_admin());

-- ---------- realtime ----------
-- Adds each table to realtime unless it's already there, so this is safe to re-run.
do $$
declare t text;
begin
  foreach t in array array['play_sessions', 'play_players', 'play_events'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
