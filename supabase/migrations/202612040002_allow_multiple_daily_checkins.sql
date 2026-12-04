-- Rollback: restore the athlete/date primary key after removing duplicate athlete/date rows.
alter table public.athlete_daily_checkins drop constraint athlete_daily_checkins_pkey;
alter table public.athlete_daily_checkins add column id uuid not null default gen_random_uuid();
alter table public.athlete_daily_checkins add constraint athlete_daily_checkins_pkey primary key (id);
create index athlete_daily_checkins_athlete_date_idx
  on public.athlete_daily_checkins (athlete_id, checkin_date desc);
