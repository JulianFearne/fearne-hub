-- recipe-search-migration.sql
-- Run in the Supabase SQL Editor (project zcfidrjkpobpetxqmjiy).
--
-- Backs the recipe search and filters:
--   1. recipes.ingredient_names: every ingredient name in a recipe, lower
--      case, one per line. The recipe list loads this (not the full
--      ingredients) so "search by ingredient" works without downloading
--      every recipe in full.
--   2. recipes.method_text: the method steps as one lower-case string, so
--      the "search the method" option can look for words like "slow cooker"
--      on the server.
--   3. recipe_favourites: each person's starred recipes.
--
-- Both columns are generated: Postgres fills them in for every existing
-- recipe when they're added, and keeps them up to date on every insert and
-- edit. No existing column or row value is changed. The app keeps working
-- before this is run; the ingredient search, method search and favourites
-- just say they need this SQL.
--
-- Safe to run more than once.


-- ---------------------------------------------------------------------------
-- Step 1: look (read-only). ingredients should be jsonb (or json); steps
-- jsonb, json or text[]. Step 2 handles each of those.
-- ---------------------------------------------------------------------------

select attname as column_name, format_type(atttypid, atttypmod) as data_type
from pg_attribute
where attrelid = 'public.recipes'::regclass
  and attname in ('id', 'ingredients', 'steps')
  and not attisdropped;


-- ---------------------------------------------------------------------------
-- Step 2: helper functions and the two generated columns
-- ---------------------------------------------------------------------------

-- Ingredient names from an ingredients list ([{ name, amount } | { group }]).
create or replace function public.recipe_ingredient_names(ingredients jsonb)
returns text
language sql
immutable
as $$
  select coalesce(string_agg(lower(trim(e ->> 'name')), E'\n'), '')
  from jsonb_array_elements(
    case when jsonb_typeof(ingredients) = 'array' then ingredients else '[]'::jsonb end
  ) as e
  where jsonb_typeof(e) = 'object' and coalesce(trim(e ->> 'name'), '') <> ''
$$;

-- Method steps (a list of strings) as one lower-case string.
create or replace function public.recipe_method_text(steps jsonb)
returns text
language sql
immutable
as $$
  select coalesce(lower(string_agg(s, E'\n')), '')
  from jsonb_array_elements_text(
    case when jsonb_typeof(steps) = 'array' then steps else '[]'::jsonb end
  ) as s
$$;

create or replace function public.recipe_method_text(steps text[])
returns text
language sql
immutable
as $$
  select coalesce(lower(array_to_string(steps, E'\n')), '')
$$;

do $$
declare
  ing_type text;
  steps_type text;
  ing_expr text;
  steps_expr text;
begin
  select format_type(atttypid, atttypmod) into ing_type
  from pg_attribute where attrelid = 'public.recipes'::regclass and attname = 'ingredients';
  select format_type(atttypid, atttypmod) into steps_type
  from pg_attribute where attrelid = 'public.recipes'::regclass and attname = 'steps';

  ing_expr := case ing_type
    when 'jsonb' then 'public.recipe_ingredient_names(ingredients)'
    when 'json' then 'public.recipe_ingredient_names(ingredients::jsonb)'
  end;
  steps_expr := case steps_type
    when 'jsonb' then 'public.recipe_method_text(steps)'
    when 'json' then 'public.recipe_method_text(steps::jsonb)'
    when 'text[]' then 'public.recipe_method_text(steps)'
  end;

  if ing_expr is null then
    raise exception 'recipes.ingredients is %, expected jsonb or json: nothing changed', ing_type;
  end if;
  if steps_expr is null then
    raise exception 'recipes.steps is %, expected jsonb, json or text[]: nothing changed', steps_type;
  end if;

  execute format(
    'alter table public.recipes add column if not exists ingredient_names text generated always as (%s) stored',
    ing_expr);
  execute format(
    'alter table public.recipes add column if not exists method_text text generated always as (%s) stored',
    steps_expr);
end
$$;


-- ---------------------------------------------------------------------------
-- Step 3: favourites
-- ---------------------------------------------------------------------------

-- recipe_id takes whatever type recipes.id has (uuid or bigint).
do $$
declare
  id_type text;
begin
  select format_type(atttypid, atttypmod) into id_type
  from pg_attribute where attrelid = 'public.recipes'::regclass and attname = 'id';

  execute format($f$
    create table if not exists public.recipe_favourites (
      user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
      recipe_id %s not null references public.recipes (id) on delete cascade,
      created_at timestamptz not null default now(),
      primary key (user_id, recipe_id)
    )$f$, id_type);
end
$$;

alter table public.recipe_favourites enable row level security;

-- Everyone sees, adds and removes only their own stars.
drop policy if exists "favourites: read own" on public.recipe_favourites;
create policy "favourites: read own" on public.recipe_favourites
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "favourites: add own" on public.recipe_favourites;
create policy "favourites: add own" on public.recipe_favourites
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "favourites: remove own" on public.recipe_favourites;
create policy "favourites: remove own" on public.recipe_favourites
  for delete to authenticated using (user_id = auth.uid());

-- Make the new columns and table visible to the app straight away.
notify pgrst, 'reload schema';


-- ---------------------------------------------------------------------------
-- Step 4: confirm (read-only)
-- ---------------------------------------------------------------------------

select count(*) as recipes,
       count(*) filter (where ingredient_names <> '') as with_ingredient_names,
       count(*) filter (where method_text <> '') as with_method_text
from public.recipes;

select title, left(ingredient_names, 120) as ingredient_names_start
from public.recipes
order by created_at desc
limit 5;
