-- _reference/workout-schema-v7.sql
-- Fearne Hub :: Workouts schema v7 migration.
--
-- Lets workout_sets.unit be 'metres' as well as 'reps' and 'seconds', for
-- distance work such as carries. The original table only allowed reps and
-- seconds, so logging a metres exercise failed with
-- "violates check constraint workout_sets_unit_check". Until this is run the
-- app saves such sets with unit 'reps' (the numbers are kept as they are).
--
-- Run this once in the Supabase SQL editor, after workout-schema-v6.sql.

alter table workout_sets drop constraint if exists workout_sets_unit_check;
alter table workout_sets
  add constraint workout_sets_unit_check check (unit in ('reps', 'seconds', 'metres'));
