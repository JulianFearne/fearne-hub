# Database schema (Supabase)

There's no migrations folder in this repo, the Postgres schema lives only in
the Supabase project itself. This document is reverse engineered from every
`supabase.from(...)` / `supabase.rpc(...)` call in the codebase, so it
reflects what the app *expects* to exist. Treat it as the reference for
recreating or auditing the schema, and keep it updated when a page starts
querying a new table or column.

Every table is expected to have Row Level Security enabled, following the
same pattern: rows carry a `user_id` (or `created_by`) column referencing
`auth.users`, and policies restrict reads/writes to the owning user, with
shared/family-visible data (recipes, meal plans, lists, workout
programs, games) readable by any approved user.

## `profiles`

One row per user, keyed to `auth.users`. Read/written by
`AuthContext.jsx`, `Admin.jsx` and `src/pages/accountData.js` / `Settings.jsx`.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK, references `auth.users.id` |
| `email` | text | |
| `role` | text | `admin` \| `adult` \| `kid` |
| `approved` | boolean | gates access via `ProtectedRoute` |
| `display_name` | text | nullable; nickname shown instead of email around the hub, see `displayName()` in `accountData.js` |
| `avatar_url` | text | nullable; public URL into the `avatars` storage bucket, with a `?v=` cache-busting param appended on every upload |
| `notify_push` | boolean | not null, default `false`; opted in to push notifications |
| `notify_email` | boolean | not null, default `false`; opted in to email notifications |
| `created_at` | timestamptz | |

A user's own profile should be readable by them, and updatable by them for
the account-settings columns (`display_name`, `avatar_url`, `notify_push`,
`notify_email`), but **not** for `role` or `approved`, which must stay
admin-only even though the row is theirs. See the `profiles_protect_privileged`
trigger in the consolidated SQL, which is what actually enforces that split
(a broad "own row" RLS policy alone can't distinguish which columns changed).
`admin`-role users need read + update access to every profile regardless
(approve sign-ups, change roles).

## `recipes`

Read/written by `src/pages/recipesData.js`.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `title` | text | |
| `category` | text | `breakfast` \| `starter` \| `main` \| `side` \| `bread` \| `dessert` \| `snack` \| `drink` \| `basic` (see `CATEGORIES` in `recipesData.js`; any database check on this column must allow all of them, see [`_reference/recipe-categories-migration.sql`](../_reference/recipe-categories-migration.sql)) |
| `emoji` | text | |
| `serves` | int | nullable |
| `time` | text | nullable, free text |
| `difficulty` | text | nullable, `Easy` \| `Medium` \| `Hard` |
| `tags` | text[] / jsonb | |
| `ingredients` | jsonb | array of `{ group }` or `{ name, amount }`, see [recipe-import-format.md](recipe-import-format.md) |
| `steps` | jsonb / text[] | array of strings |
| `notes` | text | nullable |
| `created_by` | uuid | references `auth.users.id` |
| `created_at` | timestamptz | |
| `ingredient_names` | text | generated: lower-case ingredient names, one per line. Loaded by the recipe list for ingredient search |
| `method_text` | text | generated: the steps as one lower-case string, for "search the method" (filtered on the server, never loaded in bulk) |

The two generated columns come from
[`_reference/recipe-search-migration.sql`](../_reference/recipe-search-migration.sql).
The app still works without them; ingredient and method search then say they
need that SQL.

Shared/family-readable; only the creator can delete their own recipe
(enforced client-side too via `canDelete={selected.created_by === user?.id}`
in `Recipes.jsx`, but should also be enforced by RLS).

## `recipe_favourites`

Each person's starred recipes, read/written by `src/pages/recipesData.js`.
Created by [`_reference/recipe-search-migration.sql`](../_reference/recipe-search-migration.sql).

| Column | Type | Notes |
|---|---|---|
| `user_id` | uuid | default `auth.uid()`, references `auth.users.id`, on delete cascade |
| `recipe_id` | same as `recipes.id` | references `recipes.id`, on delete cascade |
| `created_at` | timestamptz | |

Primary key `(user_id, recipe_id)`. RLS: each person reads, adds and removes
only their own rows.

## `meal_plan_entries`

Read/written by `src/pages/mealPlanData.js`. One row = one recipe slotted
into one meal on one day.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `entry_date` | date | ISO `YYYY-MM-DD` |
| `meal_type` | text | `breakfast` \| `lunch` \| `dinner` |
| `recipe_id` | uuid / bigint | references `recipes.id` |
| `created_by` | uuid | references `auth.users.id` |

Queried with `select('*, recipes(id, title, emoji, category, ingredients)')`
a foreign-key relationship to `recipes` must exist for that embed to work.
Shared/family-readable.

## `lists`

Read/written by `src/pages/listsData.js`. Every kind of list (shopping,
to-do, checklist) lives here. Formerly `shopping_lists`; see
[`_reference/lists-schema.sql`](../_reference/lists-schema.sql) for the
rename.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `name` | text | |
| `kind` | text | not null, default `'shopping'`; `shopping` \| `todo` \| `checklist` \| `notes`, matching the keys of `LIST_KINDS`. No check constraint, so new kinds need no schema change |
| `created_by` | uuid | references `auth.users.id` |
| `created_at` | timestamptz | |

**Not** family-wide: a list is visible only to its owner (`created_by`) and
the people it's shared with in `list_shares`. RLS enforces this through the
`list_access()` / `can_view_list()` / `can_edit_list()` / `can_manage_list()`
helpers, and a `lists_keep_owner` trigger stops `created_by` being changed.
Any approved user can create a list; only the owner or a `manage` share can
rename or delete it. See
[`_reference/lists-sharing-schema.sql`](../_reference/lists-sharing-schema.sql).

## `list_items`

Formerly `shopping_list_items`. The same columns serve every kind of list;
`amount`, `source` and `recipe_title` are only used by shopping lists;
`assigned_to` and `due_date` only by to-do lists.
A `notes` list (notepad) has a single row whose `name` holds the whole
note's text.
Readable by anyone who can view the list; added to, ticked and removed by
the owner or an `edit` / `manage` share.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `list_id` | uuid / bigint | references `lists.id` |
| `name` | text | |
| `amount` | text | nullable |
| `checked` | boolean | default `false` |
| `source` | text | `'manual'` or `'meal'` (set by `ingredientsFromEntries()` when pulled from the Meal Planner) |
| `recipe_title` | text | nullable; set when `source = 'meal'`, shown as provenance next to the item |
| `assigned_to` | uuid | nullable, references `auth.users.id` (on delete set null); used by to-do lists, `null` means "anyone" |
| `due_date` | date | nullable; used by to-do lists, open items sort soonest first and past dates show as overdue |
| `created_at` | timestamptz | |

Shared/family-readable and writable.

## `list_shares`

Read/written by `src/pages/listsData.js`. One row per person a list is
shared with (the owner never has a row).

| Column | Type | Notes |
|---|---|---|
| `list_id` | same as `lists.id` | references `lists.id`, on delete cascade |
| `user_id` | uuid | references `auth.users.id`, on delete cascade |
| `permission` | text | `view` (see it) \| `edit` (add, tick, remove items) \| `manage` (edit, plus rename, share, delete) |
| `created_at` | timestamptz | |

Primary key `(list_id, user_id)`; `setListShare()` upserts on it. Readable
by anyone who can view the list; written by the owner or a `manage` share.
A user can also delete their own row, which is how "Leave list" works.
Admins get no special access.

## `chores`

Read/written by `src/pages/choresData.js`.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `title` | text | |
| `assigned_to` | uuid | nullable, references `auth.users.id`, `null` means "anyone" |
| `frequency` | text | `once` \| `daily` \| `weekly` |
| `created_by` | uuid | references `auth.users.id` |
| `created_at` | timestamptz | |

Shared/family-readable and writable, same as lists (any approved
user can create one); only the creator or an `admin` can delete one
(enforced client-side in `Chores.jsx` via `canDelete`, should also be
enforced by RLS).

## `chore_completions`

Tracks which "period" of a chore has been done, rather than a mutable `done`
boolean, see `currentPeriodKey()` in `choresData.js`. This is what makes
daily/weekly chores reset themselves with no cron job: yesterday's
completion just doesn't match today's period key.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `chore_id` | uuid / bigint | references `chores.id` |
| `completed_by` | uuid | references `auth.users.id` |
| `period_key` | text | today's ISO date (`daily`), this week's Monday ISO date (`weekly`), or the literal `'once'` |
| `completed_at` | timestamptz | defaults to now |

Unique constraint on `(chore_id, period_key)`, `completeChore()` upserts on
that conflict target (marking complete again just updates who/when did it).
Shared/family-readable and writable.

## `calendar_events`

Read/written by `src/pages/calendarData.js`.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `title` | text | |
| `event_date` | date | ISO `YYYY-MM-DD`; for `recurrence = 'yearly'` only the month/day repeats, the stored year is irrelevant |
| `event_time` | time | nullable; `null` means all-day |
| `recurrence` | text | `none` \| `yearly` |
| `created_by` | uuid | references `auth.users.id` |
| `created_at` | timestamptz | |

Shared/family-readable and writable, same as lists and chores; only
the creator or an `admin` can delete one (enforced client-side in
`Calendar.jsx` via the same `canDelete`-style check as `Chores.jsx`, should
also be enforced by RLS).

`Calendar.jsx` also offers a "Export .ics" button that builds a one-time
`.ics` snapshot client-side (`buildICS()`/`downloadICS()` in
`calendarData.js`) for importing into Outlook/Google/Apple Calendar,
recurrence is encoded as a native `RRULE:FREQ=YEARLY` so the destination
calendar keeps it repeating. This is a one-off download, not a
live-syncing subscription; see the note in the README if a subscribable
feed URL is ever wanted instead.

## `push_subscriptions`

One row per browser/device a user has subscribed to push notifications on.
Read/written by `src/pages/pushData.js`; sent to by the `notify` Edge
Function (`supabase/functions/notify/index.ts`) using the service role key.
See [`push-notifications.md`](push-notifications.md) for the full feature.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `user_id` | uuid | references `auth.users.id` |
| `endpoint` | text | the browser push service URL, unique per subscription |
| `p256dh` | text | subscription public key, from `PushSubscription.toJSON().keys` |
| `auth` | text | subscription auth secret, from the same |
| `created_at` | timestamptz | |

Unique constraint on `endpoint`, `subscribeToPush()` upserts on that
conflict target (re-subscribing the same browser just refreshes the row).
Own-row read/write only; the `notify` function bypasses RLS entirely via the
service role key, which is expected for a trusted server-side function.

## Storage: `avatars` bucket

Profile pictures, uploaded by `uploadAvatar()` in `accountData.js`. Public
bucket (avatars aren't sensitive) with one object per user at a fixed path
`<user id>/avatar`, re-uploading overwrites it via `upsert: true`, so there's
never more than one file per user. Storage policies must restrict writes to
`(storage.foldername(name))[1] = auth.uid()::text` so a user can only
overwrite their own avatar; reads are public. See the consolidated SQL.

## `workout_programs`

Read/written by `src/lib/workoutApi.js`. A program's full definition (chains,
targets, record sections, see
[workout-program-format.md](workout-program-format.md)) is stored as one
JSON blob rather than normalised into rows.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `name` | text | |
| `description` | text | nullable |
| `author_id` | uuid | references `auth.users.id` |
| `source` | text | `'builtin'` \| `'custom'` \| `'upload'` |
| `schema_version` | int | `1` or `2`; `validateProgram()` upgrades `1` files to `2` in place, so newly-saved rows are always `2` |
| `definition` | jsonb | the full validated program object |
| `created_at` | timestamptz | |
| `delete_requested_by` | uuid | nullable, references `auth.users.id`; set by `request_program_delete()` when a non-owner asks for a programme to be removed |
| `delete_requested_at` | timestamptz | nullable, alongside `delete_requested_by` |

Shared/family-readable so everyone can pick any program from the library.
The built-in programs (`src/data/programs/calisthenics-bta.json`,
`barbell-5x5.json`) are seeded once each via `seedBuiltinProgram()`, matched
on `source = 'builtin' AND name = …` so neither is ever duplicated.

**Deleting a programme.** The author of a programme, or anyone with
`role = 'admin'`, can delete it outright (`DELETE` policy:
`auth.uid() = author_id or is_admin()`), this is what lets an admin remove
a builtin programme or someone else's, which the author-only rule used to
block entirely. Anyone else gets a "request delete" action instead
(`request_program_delete(p_program_id)`, a `SECURITY DEFINER` RPC) that only
ever sets `delete_requested_by`/`delete_requested_at`; it's deliberately not
a normal `UPDATE`, since a broad "any approved user can update
workout_programs" policy would let someone rewrite another person's
programme, not just flag it. `is_admin()` mirrors the existing
`is_adult()`/`is_approved()` pattern. See
[`_reference/workout-schema-v4.sql`](../_reference/workout-schema-v4.sql)
for the migration that added all of this to an existing table (review it
before running: it widens the DELETE policy, not just adds columns).

## `workout_enrollments`

Which program each user currently has loaded. One row per
`(user_id, program_id)` pair, only one `is_active` at a time per user.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `user_id` | uuid | references `auth.users.id` |
| `program_id` | uuid / bigint | references `workout_programs.id` |
| `is_active` | boolean | |
| `started_at` | timestamptz | |

Unique constraint on `(user_id, program_id)`, `enrollInProgram()` upserts on
that conflict target. Own-row read/write only.

## `workout_progress`

Per-user, per-program, per-chain position on the ladder.

| Column | Type | Notes |
|---|---|---|
| `user_id` | uuid | references `auth.users.id` |
| `program_id` | uuid / bigint | references `workout_programs.id` |
| `chain_id` | text | matches a chain's `id` inside the program's `definition.chains` |
| `current_index` | int | index into that chain's `exercises` array |
| `streak` | int | consecutive sessions hitting target at the current index |
| `current_load_kg` | numeric | nullable; the chain's current working weight, only meaningful when the chain's `progression.mode` is `"load"` |

Unique constraint on `(user_id, program_id, chain_id)`, everything upserts
on that conflict target. Own-row read/write only. See
[`_reference/workout-schema-v2.sql`](../_reference/workout-schema-v2.sql) for
the migration that added `current_load_kg` to an existing table.

## `workout_sessions`

One row per completed (or in-progress) workout session.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `user_id` | uuid | references `auth.users.id` |
| `program_id` | uuid / bigint | references `workout_programs.id` |
| `performed_at` | timestamptz | defaults to now on insert |
| `duration_seconds` | int | nullable, set on finish |
| `record_selections` | jsonb | `{ [recordSectionId]: string[] }`, the tick-list choices made during the session |
| `notes` | text | nullable |

`startSession()` inserts a bare row (so a session exists as soon as the
first set is logged); `finishSession()` updates it with duration, notes and
record selections. Own-row read/write only.

## `workout_sets`

One row per logged exercise (all the sets ticked off for it, saved
together on "Finish exercise"), linked to a session.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `session_id` | uuid / bigint | references `workout_sessions.id`, nullable |
| `user_id` | uuid | references `auth.users.id` |
| `program_id` | uuid / bigint | references `workout_programs.id` |
| `chain_id` | text | |
| `exercise_index` | int | position in the chain at the time of logging |
| `exercise_name` | text | denormalised, so history reads correctly even if the program definition changes later |
| `unit` | text | `'reps'` \| `'seconds'` \| `'metres'` |
| `amounts` | jsonb / int[] | one number per set logged |
| `load_kg` | numeric | nullable; the working weight this set was logged at, only set for chains in load mode |
| `side` | text | nullable; `'left'` \| `'right'` for a `per_side` chain, otherwise `null` |
| `rpe` | numeric | nullable, 1-10 in half-point steps; optional, entered at logging time |
| `loads_kg` | numeric[] | nullable; one weight per set, lined up with `amounts` (drop sets). Empty for rows from before v5 and for bodyweight chains, which fall back to `load_kg` |
| `note` | text | nullable, up to 500 characters; the exercise's note for that day ("did 4 negatives"). Written on the first row of a per-side pair |
| `hit_target` | boolean | true unless this row was a miss (below the rep floor, or too few sets) |
| `advanced` | boolean | true if this set pushed the chain up a rung, or (load mode) increased the working weight |
| `performed_at` | timestamptz | defaults to now |

A `per_side` chain writes **two** rows per logged set (one `side: 'left'`,
one `side: 'right'`) for the same session/chain/exercise_index, rather than
one row with two amounts. Own-row read/write only. Used both for the session
detail view and the per-chain progress chart (`listSetsForChain`). See
[`_reference/workout-schema-v2.sql`](../_reference/workout-schema-v2.sql) for
the migration that added `load_kg` and `side`, and
[`_reference/workout-schema-v3.sql`](../_reference/workout-schema-v3.sql) for
`rpe`, and [`_reference/workout-schema-v5.sql`](../_reference/workout-schema-v5.sql)
for `loads_kg`, `note` and own-row delete policies on `workout_sets` and
`workout_sessions`, and [`_reference/workout-schema-v7.sql`](../_reference/workout-schema-v7.sql)
for letting `unit` be `'metres'` (the original check constraint allowed only
reps and seconds; until v7 is run the app saves distances as `'reps'`).

Day assignment (`day`), supersets (`superset_group`), the `"metres"` unit
and `video_url` are all fields inside the `definition` jsonb on
`workout_programs`, so none of them need a database column of their own.

## `exercise_guides`

The family's shared library of exercise how-to cues, read and written by
`src/lib/sharedGuides.js`. See
[`_reference/workout-schema-v6.sql`](../_reference/workout-schema-v6.sql).

| Column | Type | Notes |
|---|---|---|
| `key` | text | PK; the exercise name loosened by `guideKey()` (lower case, hyphens and plurals ignored) |
| `name` | text | the name as first written, for display |
| `guide` | jsonb | `{ setup: [], cues: [], mistakes: [] }` |
| `created_by` / `updated_by` | uuid | default `auth.uid()` |
| `created_at` / `updated_at` | timestamptz | |

Approved users can read, insert and update; nobody deletes through the app.
Saving a programme inserts with "ignore duplicates", so the first version of
an exercise's cues is kept; edits from the builder or the cue library replace.

## `body_weight_logs`

Optional body-weight tracker, gated to adults/admins by the `is_adult()` RPC
(see below).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid / bigint | PK |
| `user_id` | uuid | references `auth.users.id` |
| `logged_on` | date | ISO `YYYY-MM-DD` |
| `weight_kg` | numeric | validated client-side to `0 < kg < 500` |
| `note` | text | nullable |

Unique constraint on `(user_id, logged_on)`, `logWeight()` upserts on that
conflict target ("one entry per day, saving again replaces it"). Own-row
read/write only.

### `is_adult()` RPC

`canLogWeight()` calls `supabase.rpc('is_adult')` with no arguments and
expects a boolean back. This should be a Postgres function (`SECURITY
DEFINER` reading `profiles.role` for `auth.uid()`) that returns `true` when
the calling user's role is `adult` or `admin`. Any RPC error is treated as
"not allowed" client-side.

## Games: `game_sessions`, `game_players`, `game_submissions`

Backing store for "Animal Place Thing" (`src/pages/AnimalPlaceThing.jsx`).
Scoring itself is never stored, it's recomputed on the fly from these rows
by the pure functions in `src/pages/scoring.js`, so there's no `score`
column anywhere.

**These three tables are the one part of the schema deliberately reachable
by people with no Fearne Hub account.** The game route
(`/games/animal-place-thing`) isn't behind `ProtectedRoute`, and anyone who
opens it with no session gets signed in via **Supabase anonymous sign-in**
(`signInAsGuest()` in `src/pages/animalPlaceThingData.js`) the moment they
create or join a game, a real `auth.users` row and `auth.uid()`, just with
no email/password and no `profiles` row. Their `game_players.display_name`
is whatever nickname they typed, not derived from a hub account. Two
consequences for the schema:

- **RLS on these three tables must key off `auth.uid() IS NOT NULL`, never
  `is_approved()`** (or anything else that reads `profiles`), an anonymous
  guest has no profile row and would be blocked outright. Every other table
  in this document *should* stay gated behind hub approval; these three are
  the exception.
- Requires **Authentication → Sign In / Providers → Anonymous Sign-Ins**
  enabled in the Supabase project, or `signInAsGuest()` fails for anyone
  without an existing session.

### `game_sessions`

| Column | Type | Notes |
|---|---|---|
| `id` | text | PK, the 6-character join code (see `randCode()`), not a uuid |
| `host_id` | uuid | references `auth.users.id` |
| `phase` | text | `'lobby'` \| `'playing'` \| `'round_result'` \| `'final'` |
| `end_condition` | text | `'manual'` \| `'points'` \| `'alphabet'` |
| `point_goal` | int | nullable, only set when `end_condition = 'points'` |
| `rules_version` | int | stamped from `RULES_VERSION` in `scoring.js` at creation; joiners are blocked if their bundle's version differs |
| `current_letter` | text | single letter, current round |
| `used_letters` | text[] | letters already played this game |
| `round` | int | current round number, starts at 0 |
| `deadline` | timestamptz | nullable; round end time, drives the countdown |
| `category_set` | text | `'classic'` \| `'world'` \| `'bigKids'`, selects which named list from `CATEGORY_SETS` in `scoring.js` this session scores against; defaults to `'classic'` |
| `round_seconds` | int | round length in seconds, host-selectable (60/90/120); defaults to 90 |

### `game_players`

| Column | Type | Notes |
|---|---|---|
| `session_id` | text | references `game_sessions.id` |
| `user_id` | uuid | references `auth.users.id` |
| `display_name` | text | |
| `joined_at` | timestamptz | |

Primary key / unique constraint on `(session_id, user_id)`, joining upserts.
A player leaving deletes their row (`match({ session_id, user_id })`).

### `game_submissions`

| Column | Type | Notes |
|---|---|---|
| `session_id` | text | references `game_sessions.id` |
| `round` | int | |
| `user_id` | uuid | references `auth.users.id` |
| `answers` | jsonb | keyed by category name, e.g. `{ Object, Name, Animal, Place, Food }` for the classic set, the actual keys depend on the session's `category_set` (see `CATEGORY_SETS` in `scoring.js`) |

Unique constraint on `(session_id, round, user_id)`, one submission per
player per round, upserted on submit or on timer expiry.

All three game tables need **Realtime** enabled in Supabase (Database →
Replication), since `AnimalPlaceThing.jsx` subscribes to `postgres_changes`
on all three, filtered by `session_id`. RLS should allow any authenticated
user (hub member or anonymous guest alike) to read every row, and to
insert/update/delete only rows that are theirs, `host_id = auth.uid()` on
`game_sessions` insert, `user_id = auth.uid()` on `game_players` and
`game_submissions` writes. Session codes double as the shared secret for
joining a specific game; there's otherwise no per-game access control (any
authenticated user can read any session's rows if they know or guess the
code).

## Games: `c4_sessions`, `c4_players`, `c4_moves`

Backing store for online Connect Four (`src/pages/games/connect-four/`).
Unlike AnimalPlaceThing, this one is gated behind hub login/approval like
every other feature (no anonymous-guest exception), RLS uses `is_approved()`
throughout. The board and winner are never stored; they're derived from the
move rows by `deriveState()` in `engine.js`. Full column-by-column definition,
RLS policies and realtime setup live in
[`_reference/connect-four-schema.sql`](../_reference/connect-four-schema.sql)
run that file to create these tables.

## Games: `gf_sessions`, `gf_players`, `gf_events`

Backing store for online Go Fish (`src/pages/games/go-fish/`). Same
`is_approved()`-gated pattern as Connect Four. Hands, the pond, whose turn it
is and completed books are never stored, they're derived by
`deriveState()` in `engine.js` from `gf_sessions.deck_seed` (feeds the shared
`mulberry32` seeded shuffle in `src/pages/games/lib/deck.js`) plus the
append-only `gf_events` log of "who asked whom for what rank" rows. Full
definition, RLS policies and realtime setup live in
[`_reference/go-fish-schema.sql`](../_reference/go-fish-schema.sql), run
that file to create these tables.

## Games: `bs_sessions`, `bs_players`, `bs_shots`

Backing store for online Battleship (`src/pages/games/battleship/`). Same
`is_approved()`-gated pattern as Connect Four and Go Fish. Each player's
fleet (ship positions only) is saved to their `bs_players.fleet` row when
they tap Ready, and can't be changed after that. Hits, sunk ships, whose turn
it is and the winner are never stored; they're derived by `deriveOnline()` in
`engine.js` from the two fleets plus the append-only `bs_shots` log. A
finished game's `rematch_id` points at the follow-up game so the other player
can join it with one tap. Invite links look like
`/games/battleship?code=ABCD`. Full definition, RLS policies and realtime
setup live in
[`_reference/battleship-schema.sql`](../_reference/battleship-schema.sql),
run that file to create these tables.

## Games: `ludo_sessions`, `ludo_players`, `ludo_events`

Backing store for online Ludo (`src/pages/games/ludo/`). Same
`is_approved()`-gated pattern as Go Fish: the host shares a code or invite
link (`/games/ludo?code=ABCD`), 2-4 players join, the host starts (which
stamps `num_players`). Each turn is a `roll` row and, if a token can move, a
`move` row; token positions, turns and the winner are derived by
`deriveOnline()` in `engine.js`, never stored. Full definition, RLS policies
and realtime setup live in
[`_reference/ludo-schema.sql`](../_reference/ludo-schema.sql), run that
file to create these tables.

## Games: `snl_sessions`, `snl_players`, `snl_rolls`

Backing store for online Snakes and Ladders
(`src/pages/games/snakes-and-ladders/`). Same lobby pattern as Ludo (code or
invite link `/games/snakes-and-ladders?code=ABCD`, host starts with 2-4
players). There are no choices in the game, so each turn is one `snl_rolls`
row; positions, turns and the winner are derived by `deriveOnline()` in
`engine.js`. Full definition, RLS policies and realtime setup live in
[`_reference/snakes-and-ladders-schema.sql`](../_reference/snakes-and-ladders-schema.sql)
run that file to create these tables.

## Games: `wt_sessions`, `wt_players`

Backing store for online Wobbly Towers races
(`src/pages/games/wobbly-towers/`). Each player's tower is simulated on their
own device, so these tables hold only the lobby, the race settings (`mode`,
`goal` height and the `seed` that gives everyone the same pieces), who is
`out`, and the winner. Live heights and attack power-ups go over a Realtime
broadcast channel (`wt-<session id>`), which needs no table. Invite links look
like `/games/wobbly-towers?code=ABCD`. Full definition, RLS policies and
realtime setup live in
[`_reference/wobbly-towers-schema.sql`](../_reference/wobbly-towers-schema.sql)
run that file to create these tables.

## Games: `ck_sessions`, `ck_players`, `ck_moves`

Backing store for online Checkers (`src/pages/games/checkers/`), the same
sessions + players + append-only log pattern as Ludo. Two seats: the host is
Red (seat 0) and goes first; the game turns `active` when a second player
joins as White. Each move is one `ck_moves` row holding its path of squares
(`'21-14-5'` for a double jump); the board, turn and winner are derived by
`deriveOnline()` in `engine.js`, which skips anything illegal. Finished games
can point at a `rematch_id`. Invite links look like `/games/checkers?code=ABCD`.
Full definition, RLS policies and realtime setup live in
[`_reference/checkers-schema.sql`](../_reference/checkers-schema.sql), run
that file to create these tables.

## Games: `ch_sessions`, `ch_players`, `ch_moves`

Backing store for online Chess (`src/pages/games/chess/`), the same shape as
Checkers. The host is White (seat 0) and goes first; the game turns `active`
when a second player joins as Black. Each move is one `ch_moves` row in UCI
form (`'e2e4'`, `'e7e8q'` for a promotion); the position, turn and result are
derived by replaying them through chess.js (`replay()` in `engine.js`).
Finished games can point at a `rematch_id`. Invite links look like
`/games/chess?code=ABCD`. Full definition, RLS policies and realtime setup
live in [`_reference/chess-schema.sql`](../_reference/chess-schema.sql), run
that file to create these tables.

## Games: `gc_sessions`, `gc_players`

Backing store for online Gem Clash matches (`src/pages/games/gem-clash/`),
the same shape as the Wobbly Towers races. Each player's well runs on their
own phone, so these tables hold only the lobby, the settings (`mode`:
`versus` for Normal or `easy`, and the `seed` that gives everyone the same
pairs), who is `out` (with their `score`), and the winner. Live snapshots of
each well and the junk thrown between players go over a Realtime broadcast
channel (`gc-<session id>`), which needs no table. Invite links look like
`/games/gem-clash?code=ABCD`. Full definition, RLS policies and realtime
setup live in
[`_reference/gem-clash-schema.sql`](../_reference/gem-clash-schema.sql),
run that file to create these tables.

## Games: `play_sessions`, `play_players`, `play_events`

Shared by every online game added since December 2026 (Colour Clash, Family
Dice, Sketch and Guess, Bingo), told apart by `play_sessions.game`. A session
has a join `code`, a `seed` and an optional `rematch_id`; `play_events` is an
append-only log of `{ seat, event_number, data }`, where `data` is whatever
JSON that game's `engine.js` replays. SQL, RLS policies and realtime setup:
[`_reference/online-games-migration.sql`](../_reference/online-games-migration.sql),
which also adds `rematch_id` to the older games that lacked it.

## Games: `quiz_questions`

The family's own questions for Family Quiz, on top of the ones built in. Same
SQL file.

## Games: `game_scores`

Family high scores (`src/pages/games/lib/scores.js`). One row per finished
game: `user_id`, `display_name` (as it was when the score was made),
`game`, `board` and an integer `score`. `game` and `board` are free text so
a new game or mode needs no SQL; which way each board ranks (higher or
lower wins) and how a score is shown live in
`src/pages/games/lib/scoreBoards.js`. Boards show each person's best.
Readable by approved users, insertable for your own `user_id`, deletable by
the owner or an admin. Scores made offline are queued in localStorage
(`fh-score-queue`) and inserted later. Full definition and RLS policies
live in
[`_reference/game-scores-schema.sql`](../_reference/game-scores-schema.sql)
run that file to create the table.

## Wardrobe: `wardrobe_state` (+ `wardrobe` storage bucket)

Read/written by `public/wardrobe/index.html`, a standalone build of
`prototypes/wardrobe/` (see `store-hub.js`) served at `/wardrobe/`, linked
from the Wardrobe tile on Home. SQL: [`_reference/wardrobe-state-schema.sql`](../_reference/wardrobe-state-schema.sql).

| Column | Type | Notes |
|---|---|---|
| `user_id` | uuid | PK, references `auth.users.id` |
| `state` | jsonb | the whole wardrobe: style profile, items, saved outfits, week plans |
| `updated_at` | timestamptz | set by the client on every save; used to pick up edits from another device |

**Owner-only**, unlike the family-shared tables: one policy, `user_id =
auth.uid()`, for every operation. Photos live in the private `wardrobe`
bucket at `<user id>/<item id>.jpg`, with a matching owner-only policy on
`storage.objects`, and are shown through 7-day signed URLs. A normalised
replacement for a full React section is drafted in
`_reference/wardrobe-schema.sql` but not applied.
