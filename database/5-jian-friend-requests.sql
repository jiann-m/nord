-- Jian: Friends (friend requests), from the Phase 1 feedback
-- Changes the friendships table: one row is now a request that the other person accepts.
-- Run this file after the four files before it.

-- 1. A request starts as 'pending' and becomes 'accepted' when the other person says yes
alter table public.friendships
  add column status text not null default 'pending' check (status in ('pending', 'accepted'));

-- Only one row for each pair of people, whoever asked first
create unique index friendships_one_per_pair
  on public.friendships (least(user_id, friend_id), greatest(user_id, friend_id));

-- When accepting, only the status may change (not who the request is from or to)
revoke update on public.friendships from authenticated;
grant update (status) on public.friendships to authenticated;

-- 2. New rules. Remove the old ones first.
drop policy "Read own friends" on public.friendships;
drop policy "Add own friends" on public.friendships;
drop policy "Remove own friends" on public.friendships;

-- I can see the requests I sent and the ones sent to me
create policy "Read my requests" on public.friendships
  for select to authenticated
  using ( (select auth.uid()) = user_id or (select auth.uid()) = friend_id );

-- I can only send a request as myself, and it starts as pending
create policy "Send a request" on public.friendships
  for insert to authenticated
  with check ( (select auth.uid()) = user_id and status = 'pending' );

-- Only the person who received the request can accept it
create policy "Accept a request" on public.friendships
  for update to authenticated
  using ( (select auth.uid()) = friend_id )
  with check ( (select auth.uid()) = friend_id and status = 'accepted' );

-- Either person can delete the row: cancel a request, decline it, or remove a friend
create policy "Cancel, decline or remove" on public.friendships
  for delete to authenticated
  using ( (select auth.uid()) = user_id or (select auth.uid()) = friend_id );

-- 3. The leaderboard reads the workouts of accepted friends, whoever sent the request
drop policy "Read friends' workouts" on public.workouts;

create policy "Read friends' workouts" on public.workouts
  for select to authenticated
  using ( user_id in (
    select friend_id from public.friendships where user_id = (select auth.uid()) and status = 'accepted'
    union
    select user_id from public.friendships where friend_id = (select auth.uid()) and status = 'accepted'
  ) );