-- Rahma: Profile, Stats, Challenges (and Sign Up makes the profile row)
-- Tables: profiles, challenges, challenge_members
-- Stats has no table of its own: it adds up the workouts table.

-- 1. Profiles: one row per user. The id is the user's id from Supabase Auth.
-- Sign up only asks for the name, so the body details start with defaults the user changes on Profile.
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) >= 2),
  age_years integer not null default 20 check (age_years between 13 and 100),
  weight_kg numeric not null default 70 check (weight_kg between 30 and 250),
  height_cm numeric not null default 170 check (height_cm between 100 and 230),
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Every signed-in user can read names (the leaderboard shows friends' names). There is no email here.
create policy "Signed-in users read profiles" on public.profiles
  for select to authenticated
  using ( true );

create policy "Add own profile" on public.profiles
  for insert to authenticated
  with check ( (select auth.uid()) = id );

create policy "Edit own profile" on public.profiles
  for update to authenticated
  using ( (select auth.uid()) = id )
  with check ( (select auth.uid()) = id );

-- 2. Challenges. The same list for everyone, so signed-in users can only read it.
create table public.challenges (
  id text primary key,
  title text not null check (char_length(title) > 0),
  description text not null,
  kind text not null check (kind in ('team', 'solo')),
  workout_type text not null default 'any' check (workout_type in ('running', 'walking', 'cycling', 'any')),
  target_km numeric not null check (target_km > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);

alter table public.challenges enable row level security;

create policy "Signed-in users read challenges" on public.challenges
  for select to authenticated
  using ( true );

insert into public.challenges (id, title, description, kind, workout_type, target_km, starts_at, ends_at) values
  ('c1', 'BUE 100 km', 'Run, walk or ride with your class to reach 100 km together.', 'team', 'any', 100, now(), now() + interval '30 days'),
  ('c2', 'Weekend 10K', 'Cover 10 km this weekend, any workout type.', 'solo', 'any', 10, now(), now() + interval '3 days'),
  ('c3', 'Campus Loop Crew', 'Five laps of the campus loop as a team.', 'team', 'any', 18, now(), now() + interval '14 days'),
  ('c4', 'Ride 50', 'Cycle 50 km in two weeks.', 'solo', 'cycling', 50, now(), now() + interval '14 days');

-- 3. Who joined which challenge, and how far they got
create table public.challenge_members (
  challenge_id text not null references public.challenges (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  progress_km numeric not null default 0 check (progress_km >= 0),
  primary key (challenge_id, user_id)
);

alter table public.challenge_members enable row level security;

-- Everyone can read the members (team progress and the member count need them)
create policy "Signed-in users read members" on public.challenge_members
  for select to authenticated
  using ( true );

create policy "Join as yourself" on public.challenge_members
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Update own progress" on public.challenge_members
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Leave as yourself" on public.challenge_members
  for delete to authenticated
  using ( (select auth.uid()) = user_id );