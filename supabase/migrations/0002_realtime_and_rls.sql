-- Phase 6: Enable Supabase Realtime for Crowd Mode and modernize RLS policies (TO role instead of deprecated auth.role())
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'requests'
  ) then
    alter publication supabase_realtime add table public.requests;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sets'
  ) then
    alter publication supabase_realtime add table public.sets;
  end if;
end $$;

drop policy if exists "tracks_auth_write" on public.tracks;
create policy "tracks_auth_write" on public.tracks
  for all to authenticated, service_role using (true) with check (true);

drop policy if exists "hooks_auth_write" on public.hooks;
create policy "hooks_auth_write" on public.hooks
  for all to authenticated, service_role using (true) with check (true);

drop policy if exists "telemetry_service_read" on public.telemetry;
create policy "telemetry_service_read" on public.telemetry
  for select to service_role using (true);

drop policy if exists "sets_owner_update" on public.sets;
create policy "sets_owner_update" on public.sets
  for update to authenticated, service_role, anon
  using ((select auth.uid()) = owner_id or owner_id is null)
  with check ((select auth.uid()) = owner_id or owner_id is null);

drop policy if exists "requests_moderate_update" on public.requests;
create policy "requests_moderate_update" on public.requests
  for update to authenticated, service_role, anon
  using (true)
  with check (status in ('pending', 'approved', 'rejected', 'played'));
