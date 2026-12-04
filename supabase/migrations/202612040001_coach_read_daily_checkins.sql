-- Rollback: drop policy "linked coaches read athlete daily check-ins" on public.athlete_daily_checkins.
create policy "linked coaches read athlete daily check-ins" on public.athlete_daily_checkins
  for select to authenticated using (
    public.current_user_has_role('coach')
    and public.is_active_coach_athlete((select auth.uid()), athlete_id)
  );

comment on table public.athlete_daily_checkins is 'Athletes manage their own daily recovery and nutrition check-ins; their currently linked coach can read them.';
