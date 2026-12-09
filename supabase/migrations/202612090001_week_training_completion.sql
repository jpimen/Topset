create table public.week_training_completions (
  assignment_id uuid not null references public.program_assignments(id) on delete cascade,
  week_id uuid not null references public.weeks(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (assignment_id, week_id)
);
alter table public.week_training_completions enable row level security;
grant select, insert, delete on public.week_training_completions to authenticated;
create policy "athletes manage own active week completion" on public.week_training_completions
  for all to authenticated using (
    athlete_id = (select auth.uid()) and public.current_user_has_role('athlete')
    and exists (select 1 from public.program_assignments a where a.id = assignment_id and a.athlete_id = athlete_id
      and a.status = 'active' and a.start_date <= current_date and public.is_active_coach_athlete(a.coach_id, a.athlete_id))
    and exists (select 1 from public.weeks w join public.program_assignments a on a.program_id = w.program_id
      where w.id = week_id and a.id = assignment_id)
  ) with check (
    athlete_id = (select auth.uid()) and public.current_user_has_role('athlete')
    and exists (select 1 from public.program_assignments a where a.id = assignment_id and a.athlete_id = athlete_id
      and a.status = 'active' and a.start_date <= current_date and public.is_active_coach_athlete(a.coach_id, a.athlete_id))
    and exists (select 1 from public.weeks w join public.program_assignments a on a.program_id = w.program_id
      where w.id = week_id and a.id = assignment_id)
  );
create policy "coaches read linked week completion" on public.week_training_completions
  for select to authenticated using (
    public.current_user_has_role('coach') and exists (
      select 1 from public.program_assignments a where a.id = assignment_id and a.coach_id = (select auth.uid())
        and a.athlete_id = athlete_id and a.status = 'active' and public.is_active_coach_athlete(a.coach_id, a.athlete_id))
  );
