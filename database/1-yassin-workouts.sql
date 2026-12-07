-- Yassin: Workout Setup, Workout Summary, History
-- Tables: suggested_routes, workouts, weather_snapshots
-- Run this file FIRST: the other files point to the workouts table.

-- 1. Suggested routes (Workout Setup). The same list for everyone, so signed-in users can only read it.
create table public.suggested_routes (
  id text primary key,
  name text not null check (char_length(name) > 0),
  area text not null,
  distance_km numeric not null check (distance_km > 0),
  elevation_m numeric not null default 0,
  surface text not null check (surface in ('road', 'park', 'track')),
  workout_types text[] not null,
  points jsonb not null,
  cached_at timestamptz not null default now()
);

alter table public.suggested_routes enable row level security;

create policy "Signed-in users read routes" on public.suggested_routes
  for select to authenticated
  using ( true );

insert into public.suggested_routes (id, name, area, distance_km, surface, workout_types, points) values
  ('campus-loop', 'BUE campus loop', 'El Shorouk', 3.6, 'road', array['running', 'walking'],
   '[{"latitude":30.1185,"longitude":31.605},{"latitude":30.1205,"longitude":31.6062},{"latitude":30.1222,"longitude":31.6085},{"latitude":30.1218,"longitude":31.6112},{"latitude":30.1198,"longitude":31.6128},{"latitude":30.1176,"longitude":31.612},{"latitude":30.1162,"longitude":31.6098},{"latitude":30.1166,"longitude":31.6072},{"latitude":30.1185,"longitude":31.605}]'),
  ('park-loop', 'Shorouk park loop', 'El Shorouk', 4.2, 'park', array['running', 'walking'],
   '[{"latitude":30.1302,"longitude":31.5951},{"latitude":30.1318,"longitude":31.5968},{"latitude":30.1315,"longitude":31.5994},{"latitude":30.1296,"longitude":31.6006},{"latitude":30.128,"longitude":31.5988},{"latitude":30.1284,"longitude":31.5962},{"latitude":30.1302,"longitude":31.5951}]'),
  ('ring-road', 'Ring road', 'El Shorouk', 18.5, 'road', array['cycling'],
   '[{"latitude":30.1085,"longitude":31.625},{"latitude":30.1165,"longitude":31.632},{"latitude":30.1262,"longitude":31.6355},{"latitude":30.1318,"longitude":31.6268},{"latitude":30.1276,"longitude":31.6175},{"latitude":30.1168,"longitude":31.6152},{"latitude":30.1085,"longitude":31.625}]');

-- 2. Workouts (saved from Summary, listed in History). The phone makes the id (Lab 06, Part 6).
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  suggested_route_id text references public.suggested_routes (id),
  type text not null check (type in ('running', 'walking', 'cycling')),
  started_at timestamptz not null,
  duration_sec integer not null check (duration_sec >= 0),
  distance_km numeric not null check (distance_km >= 0),
  steps integer not null default 0 check (steps >= 0),
  calories integer not null default 0 check (calories >= 0),
  note text check (char_length(note) <= 140),
  created_at timestamptz not null default now()
);

alter table public.workouts enable row level security;

create policy "Read own workouts" on public.workouts
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own workouts" on public.workouts
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Edit own workouts" on public.workouts
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Delete own workouts" on public.workouts
  for delete to authenticated
  using ( (select auth.uid()) = user_id );

-- 3. The weather when a workout was saved (one row per workout, or none)
create table public.weather_snapshots (
  workout_id uuid primary key references public.workouts (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  temp_c numeric not null,
  condition text not null check (condition in ('sunny', 'cloudy', 'windy', 'rainy')),
  humidity numeric check (humidity between 0 and 100),
  wind_kph numeric check (wind_kph >= 0)
);

alter table public.weather_snapshots enable row level security;

create policy "Read own weather" on public.weather_snapshots
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Add own weather" on public.weather_snapshots
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Delete own weather" on public.weather_snapshots
  for delete to authenticated
  using ( (select auth.uid()) = user_id );