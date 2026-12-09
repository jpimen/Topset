create or replace function public.clear_live_week_completions_on_program_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.updated_at is distinct from old.updated_at then
    delete from public.week_training_completions c
    using public.program_assignments a
    where c.assignment_id = a.id
      and a.program_id = new.id
      and a.sync_mode = 'live';
  end if;
  return new;
end;
$$;

revoke all on function public.clear_live_week_completions_on_program_update() from public, anon, authenticated;
drop trigger if exists clear_live_week_completions_after_program_update on public.programs;
create trigger clear_live_week_completions_after_program_update
  after update of updated_at on public.programs
  for each row execute function public.clear_live_week_completions_on_program_update();
