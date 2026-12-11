-- recipe-categories-migration.sql
-- Run in the Supabase SQL Editor (project zcfidrjkpobpetxqmjiy).
--
-- Lets recipes.category take the four new ids added to CATEGORIES in
-- src/pages/recipesData.js: breakfast, side, bread, basic.
--
-- The repo holds no CREATE TABLE for recipes, so it isn't known whether the
-- live table limits category at all. This file copes with each case:
--   * no limit (plain text, no check): step 2 changes nothing;
--   * a check constraint that mentions category: it is replaced by one that
--     allows all nine ids;
--   * a Postgres enum type: the four values are added to it.
-- Existing rows are not touched in any case. Every old id is still allowed,
-- so the new constraint validates against the rows already there.
--
-- Run step 1 first and read its output: it is read-only. If it shows a
-- trigger, function or policy that checks category, that needs a manual
-- edit (step 2 does not change those).


-- ---------------------------------------------------------------------------
-- Step 1: look (read-only)
-- ---------------------------------------------------------------------------

-- The column's type (text, an enum, or a domain).
select a.attname as column_name,
       format_type(a.atttypid, a.atttypmod) as data_type,
       t.typtype as type_kind  -- b = base (text), e = enum, d = domain
from pg_attribute a
join pg_type t on t.oid = a.atttypid
where a.attrelid = 'public.recipes'::regclass
  and a.attname = 'category';

-- Check constraints on recipes.
select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.recipes'::regclass
  and contype = 'c';

-- RLS policies on recipes that mention category.
select policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'recipes'
  and (coalesce(qual, '') ilike '%category%' or coalesce(with_check, '') ilike '%category%');

-- Triggers on recipes, and any function whose body names an existing
-- category id (a sign it validates the value itself).
select tgname, tgfoid::regprocedure as trigger_function
from pg_trigger
where tgrelid = 'public.recipes'::regclass and not tgisinternal;

select p.oid::regprocedure as function_name
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosrc ilike '%dessert%';

-- How many recipes are in each category now (for comparing afterwards).
select category, count(*) from public.recipes group by category order by category;


-- ---------------------------------------------------------------------------
-- Step 2: allow the new ids
-- ---------------------------------------------------------------------------

do $$
declare
  col_type oid;
  col_kind "char";
  enum_name text;
  c record;
  had_check boolean := false;
  new_id text;
begin
  select a.atttypid, t.typtype
    into col_type, col_kind
  from pg_attribute a
  join pg_type t on t.oid = a.atttypid
  where a.attrelid = 'public.recipes'::regclass
    and a.attname = 'category';

  -- Enum column: add the new labels (existing ones are kept).
  if col_kind = 'e' then
    enum_name := format_type(col_type, null);
    foreach new_id in array array['breakfast', 'side', 'bread', 'basic'] loop
      execute format('alter type %s add value if not exists %L', enum_name, new_id);
    end loop;
    raise notice 'Added the new values to enum %', enum_name;
  end if;

  -- Check constraints that mention category: replace them with one that
  -- allows every id.
  for c in
    select conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where conrelid = 'public.recipes'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%category%'
  loop
    raise notice 'Dropping check constraint %: %', c.conname, c.def;
    execute format('alter table public.recipes drop constraint %I', c.conname);
    had_check := true;
  end loop;

  if had_check then
    alter table public.recipes
      add constraint recipes_category_check
      check (category::text in (
        'breakfast', 'starter', 'main', 'side', 'bread',
        'dessert', 'snack', 'drink', 'basic'
      ));
    raise notice 'Added recipes_category_check with all nine ids';
  end if;

  if col_kind <> 'e' and not had_check then
    raise notice 'recipes.category has no enum or check constraint: nothing to change';
  end if;
end
$$;


-- ---------------------------------------------------------------------------
-- Step 3: confirm (read-only)
-- ---------------------------------------------------------------------------

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.recipes'::regclass
  and contype = 'c';

select category, count(*) from public.recipes group by category order by category;
