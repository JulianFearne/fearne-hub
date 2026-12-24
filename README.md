# Fearne Hub

The Fearne family's shared home base, one login, multiple sections
(workouts, recipes, meal planning, games, and more to come).

## Stack

- Vite + React + React Router
- Supabase (auth + Postgres database, free tier)
- Deployed to GitHub Pages, served at fearne.org

## Run it locally

```bash
npm install
npm run dev
```

Then open the local URL it prints (usually http://localhost:5173).

There's no separate backend to run, the app talks straight to Supabase using
the client in `src/supabaseClient.js`.

## Features

- **Accounts with approval**: anyone can sign up, but new accounts sit in
  "pending" until a family admin approves them (see [Auth &
  accounts](#auth--accounts) below).
- **Recipes**: a shared recipe book with categories, search, a step-by-step
  "Cook Mode" with automatic timers, and JSON import/export for bulk-adding
  recipes (e.g. ones written up by Claude). See
  [`docs/recipe-import-format.md`](docs/recipe-import-format.md).
- **Meal Planner**: a weekly grid (breakfast/lunch/dinner × 7 days), fed by
  the recipe book, that can push its ingredients straight into a shopping
  list.
- **Lists**: shopping lists, to-do lists, reusable checklists and
  notepads, each with multiple named lists. Notepads hold free text that
  saves as you type; the others have checkable items. Shopping lists take
  amounts and can be combined into one before a shop; to-do lists can clear
  their done items and give tasks to someone with a due date; checklists
  can be unticked in one go for reuse. Chores sit on the same Lists page. Lists
  are private to whoever made them until shared with named family members
  as View, Edit or Manage. New kinds of list are added in `LIST_KINDS`
  (`src/pages/listsData.js`).
- **Chores**: assign one-off, daily or weekly chores to a family member (or
  leave them open to anyone), tick them off, and watch recurring ones reset
  themselves each day/week.
- **Calendar**: one-off or yearly-repeating events (birthdays included),
  which can be edited, and an "export .ics" button for a one-time import into
  Outlook/Google/Apple Calendar.
- **Home**: today on one screen: dinner, games waiting for your turn, chores
  to tick off, what's coming up and your workout.
- **Account settings**: a nickname and profile picture shown instead of
  your email around the hub, plus push/email notification opt-in.
- **Push & email notifications**: opt-in alerts (e.g. a chore assigned to
  you), sent by a separately-deployed Supabase Edge Function. See
  [`docs/push-notifications.md`](docs/push-notifications.md), this is the
  one feature that needs a deploy step beyond the app itself.
- **Workouts**: upload or build a bodyweight-style "progression chain"
  workout, track sets against it, and see history, per-chain progress
  charts, and an optional body-weight tracker (adults/admins only). See
  [`docs/workout-program-format.md`](docs/workout-program-format.md).
- **Games**: thirty-one of them, for one person, the computer, one phone passed
  round or several phones. See [Games](#games) below.
- **Admin**: approve sign-ups and manage everyone's role
  (`admin` / `adult` / `kid`).

## Project structure

```
src/
  main.jsx               entry point; also unwinds the GitHub Pages 404 redirect
  App.jsx                the shell: header, tab bar (side rail on a big screen), pages
  routes.jsx             every page: its address, title and options
  supabaseClient.js      Supabase client (URL + publishable anon key)
  context/AuthContext    the Supabase session + the profiles row (role, approved)
  components/            shared by features; ds/ is the design system
  lib/                   dates, sound, saved copies, notifications, workouts, recipe search
  pages/                 one file per page, with its queries in <feature>Data.js
  pages/games/           one folder per game (see Games)
  styles/                tokens/, components.css, then features/ one file per feature
tests/                   npm test
supabase/functions/notify/   Edge Function for push and email, deployed separately
docs/                    database schema, import formats, notifications, workouts
_reference/              SQL to run by hand in the Supabase SQL editor
prototypes/wardrobe/     source of public/wardrobe/, a standalone page
public/
  sw.js                  service worker; vite.config.js fills in its file list
  emberdelve/, carve/    games copied in by the workflows of their own repos
  CNAME, 404.html        custom domain and the GitHub Pages SPA workaround
```

Dates: use `localISO()` and friends from `src/lib/dates.js`, never
`toISOString()`, which gives the UTC day and is wrong just after midnight in
summer.

Offline: every page and game is saved on the phone by the service worker, and
its cache is renewed by each build, so nothing needs bumping by hand. Keep the
`CACHE_VERSION` line in `public/sw.js`, though: the emberdelve workflow edits
it.

## Games

- **Alone**: Fearne Five (a word a day), Family Quiz, Pairs, Sudoku, Freecell,
  Hangman, IQ Puzzler Pro, Island Explorers (Year 1 maths, English and Maltese;
  what it teaches is all in its `engine.js`), chess puzzles, and the arcade games Snake, Car
  Dodge, Pong, Frogger, Gem Clash, Gravity Well and Wobbly Towers.
- **Together on one phone or online**: Chess, Checkers, Connect Four,
  Battleship, Ludo, Snakes and Ladders, Go Fish, Colour Clash, Family Dice,
  Sketch and Guess, Bingo, Gem Clash, Wobbly Towers and Animal Place Thing.
- **Built in other repos**: Emberdelve and CARVE.

Each folder keeps its rules in `engine.js`, with no React, so they can be
tested. Shared parts:

| File | What it does |
|---|---|
| `games/GamesHub.jsx` | the Games page; each game is one entry in its list |
| `games/online/onlineGames.js` | every online game in one table; the rest of `online/` does the lobby, invite links, saving, reconnecting, turn alerts and rematches |
| `games/lib/scoreBoards.js` | the family score boards |
| `games/lib/GameModes.jsx`, `game.css` | the way of playing picker and the shared layout |
| `games/lib/arcade.jsx` | daily challenges and the colours they unlock |
| `games/lib/saved.js` | a game in progress, kept on the phone |
| `lib/sound.js` | sounds, and the switch that turns them off |

Scores made with no signal wait on the phone and are sent later.

### Adding a game

1. Make `src/pages/games/<key>/` with an `engine.js` and a page.
2. Add it to `src/routes.jsx` and to the list in `GamesHub.jsx`.
3. For scores, add its boards to `lib/scoreBoards.js`.
4. For online play, make the engine replay a list of moves and add an entry to
   `online/onlineGames.js`. New games share the `play_*` tables, so there is no
   SQL to write.
5. Test the engine in `tests/`.

## Tests

`npm test` checks the game rules, puzzles, dates and scoring in about 15
seconds. The deploy runs it first, so a failing test stops the site updating.

## Auth & accounts

Signup is open to anyone who visits `/login`. After confirming their email, a
new user lands on `/pending` until a family admin approves them from
`/admin`, until then `ProtectedRoute` redirects them away from everything
else. Once approved, a `profiles` row carries their `role`
(`admin` / `adult` / `kid`) and `approved` flag; `AuthContext` reads this
alongside the Supabase session on every page.

Since this is a family-only app, once everyone has an account it's worth
turning off public signups in Supabase (**Authentication → Settings →
disable "Allow new users to sign up"**) and inviting people manually from the
Supabase dashboard instead.

## Database

There's no migrations tool in this repo: the SQL in `_reference/` is run by
hand, and the schema lives in the Supabase
project itself. [`docs/database-schema.md`](docs/database-schema.md) documents
every table, column and RLS expectation the app code relies on, reverse
engineered from the Supabase queries in `src/pages/*Data.js`,
`src/lib/workoutApi.js` and `src/pages/AnimalPlaceThing.jsx`, use it as the
source of truth when recreating or auditing the schema.

`src/supabaseClient.js` hardcodes the project URL and the **anon /
publishable** key. That key is meant to be public (Supabase's own docs say
so), everything it can do is governed by Row Level Security policies on the
tables, not by keeping the key secret.

## Deploying

Every push to `main` automatically builds and deploys via the GitHub Actions
workflow in `.github/workflows/deploy.yml`, you don't need to build or
deploy by hand.

One-time setup in the GitHub repo (**Settings → Pages**):
- Under "Build and deployment", set **Source** to "GitHub Actions"
  (not "Deploy from a branch")

## Connecting the domain

The `public/CNAME` file already contains `fearne.org`, so it's included in
every build automatically. At your domain registrar, point DNS at GitHub
Pages:

- Four **A records** at the apex (`fearne.org`) pointing to:
  185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
- A **CNAME record** for `www` → `julianfearne.github.io`

Then in the repo's **Settings → Pages**, enter `fearne.org` as the custom
domain and check "Enforce HTTPS" once DNS has propagated (can take a few
minutes up to 24 hours).

## Adding a new feature later

1. Add a page in `src/pages/`, with its Supabase queries in `<feature>Data.js`
2. Add its table in Supabase with Row Level Security (see
   [`docs/database-schema.md`](docs/database-schema.md) for the pattern), and
   keep the SQL in `_reference/`
3. Add the page to `src/routes.jsx`
4. If it belongs to today, add a section to `src/pages/Home.jsx`; otherwise a
   shortcut there is enough
