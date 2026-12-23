-- editing-migration.sql
-- Run in the Supabase SQL Editor (project zcfidrjkpobpetxqmjiy). Safe to
-- re-run.
--
-- Lets people edit what they added: recipes, calendar events and chores.
-- Same rule as deleting them: whoever added it, or an admin. Until this is
-- run, the Edit buttons say the change wasn't saved.
--
-- Assumes your existing public.is_approved() and public.is_admin() helpers
-- exist. Adds policies only; nothing already there is changed or removed.

drop policy if exists "recipes update own or admin" on public.recipes;
create policy "recipes update own or admin"
  on public.recipes for update to authenticated
  using (is_approved() and (created_by = auth.uid() or is_admin()))
  with check (is_approved() and (created_by = auth.uid() or is_admin()));

drop policy if exists "calendar events update own or admin" on public.calendar_events;
create policy "calendar events update own or admin"
  on public.calendar_events for update to authenticated
  using (is_approved() and (created_by = auth.uid() or is_admin()))
  with check (is_approved() and (created_by = auth.uid() or is_admin()));

drop policy if exists "chores update own or admin" on public.chores;
create policy "chores update own or admin"
  on public.chores for update to authenticated
  using (is_approved() and (created_by = auth.uid() or is_admin()))
  with check (is_approved() and (created_by = auth.uid() or is_admin()));

-- An admin could edit anyone's recipe but only delete their own; make the
-- two match.
drop policy if exists "recipes delete by admin" on public.recipes;
create policy "recipes delete by admin"
  on public.recipes for delete to authenticated
  using (is_admin());
