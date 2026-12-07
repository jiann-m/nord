// MODEL for the Leaderboard: loads my accepted friends and their distances from Supabase,
// and builds the ranking.
import { supabase } from '@/lib/supabase';
import type { Friend } from '@/data/friends';
import type { Workout } from '@/data/workouts';
import { fetchFriendships, fetchNames, getMyId, sortFriendships } from '@/services/friends';

export type Period = 'week' | 'month';

export type Row = { id: string; name: string; distanceKm: number; isMe: boolean; rank: number };

const DAY_MS = 24 * 60 * 60 * 1000;

// How many whole days ago a workout started (0 = today)
function daysAgo(iso: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(iso);
  day.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - day.getTime()) / DAY_MS);
}

// My accepted friends, each with their distance this week and in the last 4 weeks
export async function getFriends(): Promise<Friend[]> {
  const myId = await getMyId();
  const ids = sortFriendships(await fetchFriendships(), myId).friends;
  if (ids.length === 0) return [];

  const names = await fetchNames(ids);

  // Their workouts of the last 28 days (the "Read friends' workouts" rule allows this)
  const since = new Date(Date.now() - 28 * DAY_MS).toISOString();
  const { data, error } = await supabase
    .from('workouts')
    .select('user_id, distance_km, started_at')
    .in('user_id', ids)
    .gte('started_at', since);
  if (error) throw new Error(error.message);

  return ids.map((id) => {
    const theirs = data.filter((w) => w.user_id === id);
    const weekKm = theirs.filter((w) => daysAgo(w.started_at) < 7).reduce((sum, w) => sum + Number(w.distance_km), 0);
    const monthKm = theirs.reduce((sum, w) => sum + Number(w.distance_km), 0);
    return { id, name: names[id] ?? 'Nord user', weekKm, monthKm };
  });
}

// My distance comes from my own workouts
export function myDistanceKm(workouts: Workout[], period: Period) {
  const days = period === 'week' ? 7 : 28;
  return workouts.filter((w) => daysAgo(w.startedAt) < days).reduce((sum, w) => sum + w.distanceKm, 0);
}

// Me + friends, longest distance first, with a rank number
export function buildRanking(friends: Friend[], myKm: number, period: Period): Row[] {
  const rows = [
    { id: 'me', name: 'You', distanceKm: myKm, isMe: true },
    ...friends.map((f) => ({ id: f.id, name: f.name, distanceKm: period === 'week' ? f.weekKm : f.monthKm, isMe: false })),
  ];
  return rows.sort((a, b) => b.distanceKm - a.distanceKm).map((row, index) => ({ ...row, rank: index + 1 }));
}