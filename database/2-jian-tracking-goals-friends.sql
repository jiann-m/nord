-- Jian: Live Tracking, Goals, Leaderboard
-- Tables: route_points, goals, friendships (+ one more rule on workouts for the leaderboard)
-- Run this file after 1-yassin-workouts.sql.

-- 1. The GPS points of a workout, in order (Live Tracking records them)
create table public.route_points (
  workout_id uuid not null references public.workouts (id) on delete cascade,
  seq integer not null check (seq >= 0),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  recorded_at timestamptz not null,
  primary key (workout_id, seq)
);

alter table public.route_points enable row level security;

create policy "Read own route points" on public.route_points
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own route points" on public.route_points
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Delete own route points" on public.route_points
  for delete to authenticated
  using ( (select auth.uid()) = user_id );

-- 2. Goals: one row per user (the same limits as the Goals screen)
create table public.goals (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  daily_steps integer not null check (daily_steps between 2000 and 30000),
  weekly_distance_km numeric not null check (weekly_distance_km between 5 and 200),
  updated_at timestamptz not null default now()
);

alter table public.goals enable row level security;

create policy "Read own goals" on public.goals
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own goals" on public.goals
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Edit own goals" on public.goals
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

-- 3. Friends (Leaderboard). One row = "user_id follows friend_id".
create table public.friendships (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  since timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.friendships enable row level security;

create policy "Read own friends" on public.friendships
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own friends" on public.friendships
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Remove own friends" on public.friendships
  for delete to authenticated
  using ( (select auth.uid()) = user_id );

-- 4. The leaderboard adds up my friends' distances, so I may also read my friends' workouts
create policy "Read friends' workouts" on public.workouts
  for select to authenticated
  using ( user_id in (select friend_id from public.friendships where user_id = (select auth.uid())) );