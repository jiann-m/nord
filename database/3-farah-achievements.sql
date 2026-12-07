-- Farah: Home, Achievements, Workout Details
-- Tables: badges, user_badges, personal_records
-- Run this file after 1-yassin-workouts.sql.

-- 1. The list of badges. The same for everyone, so signed-in users can only read it.
create table public.badges (
  id text primary key,
  title text not null check (char_length(title) > 0),
  description text not null,
  icon text not null,
  rule_type text not null check (rule_type in ('workout_count', 'longest_run_km', 'early_count', 'streak_days', 'total_km')),
  target numeric not null check (target > 0)
);

alter table public.badges enable row level security;

create policy "Signed-in users read badges" on public.badges
  for select to authenticated
  using ( true );

insert into public.badges (id, title, description, icon, rule_type, target) values
  ('first', 'First steps', 'Finish your first workout', 'footsteps', 'workout_count', 1),
  ('regular', 'Regular', 'Finish 10 workouts', 'barbell', 'workout_count', 10),
  ('5k', '5K runner', 'Run 5 km in one go', 'ribbon', 'longest_run_km', 5),
  ('10k', '10K club', 'Run 10 km in one go', 'medal', 'longest_run_km', 10),
  ('early', 'Early bird', '5 workouts before 8 am', 'sunny', 'early_count', 5),
  ('streak', 'Week warrior', 'Work out 7 days in a row', 'flame', 'streak_days', 7),
  ('century', 'Century', 'Cover 100 km in total', 'earth', 'total_km', 100);

-- 2. Which badges each user has earned, and when
create table public.user_badges (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  badge_id text not null references public.badges (id),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

alter table public.user_badges enable row level security;

create policy "Read own badges" on public.user_badges
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own badges" on public.user_badges
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

-- 3. Personal records: one row per kind of record, pointing to the workout that set it
create table public.personal_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('longest_run', 'fastest_run', 'longest_ride', 'longest_workout')),
  value numeric not null,
  workout_id uuid references public.workouts (id) on delete set null,
  achieved_at timestamptz not null default now(),
  primary key (user_id, kind)
);

alter table public.personal_records enable row level security;

create policy "Read own records" on public.personal_records
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own records" on public.personal_records
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Edit own records" on public.personal_records
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );