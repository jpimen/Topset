-- Rollback: drop the three added rating columns from public.athlete_daily_checkins.
alter table public.athlete_daily_checkins
  add column stress_level smallint check (stress_level is null or stress_level between 1 and 5),
  add column mood_level smallint check (mood_level is null or mood_level between 1 and 5),
  add column workout_performance smallint check (workout_performance is null or workout_performance between 1 and 5);

alter table public.athlete_daily_checkins
  drop constraint athlete_daily_checkins_nonempty;

alter table public.athlete_daily_checkins
  add constraint athlete_daily_checkins_nonempty check (
    bodyweight is not null or sleep_quality is not null or sleep_hours is not null
    or protein_grams is not null or calories_kcal is not null or carbs_grams is not null
    or fatigue_level is not null or stress_level is not null or mood_level is not null
    or workout_performance is not null
  );

comment on table public.athlete_daily_checkins is 'Athletes manage their own daily bodyweight, sleep, nutrition, recovery, stress, mood, and workout performance check-ins; their currently linked coach can read them.';
