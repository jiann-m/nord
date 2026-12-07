// MODEL for Challenges: the challenges and who joined them (Supabase, Lab 06),
// my progress from my workouts, and which of my friends are in each one.
import { supabase } from '@/lib/supabase';
import type { Challenge, ChallengeKind } from '@/data/challenges';
import type { Workout, WorkoutType } from '@/data/workouts';
import { fetchFriendships, fetchNames, getMyId, sortFriendships } from '@/services/friends';

// What the rows look like when they come back from Supabase
export type ChallengeRow = {
  id: string;
  title: string;
  description: string;
  kind: ChallengeKind;
  workout_type: WorkoutType | 'any';
  target_km: number;
  starts_at: string;
  ends_at: string;
};
export type MemberRow = { challenge_id: string; user_id: string; progress_km: number };

const DAY_MS = 24 * 60 * 60 * 1000;

// My km that count for this challenge: the right workout type, between its start and its end
export function myProgressKm(row: ChallengeRow, workouts: Workout[]) {
  const start = Date.parse(row.starts_at);
  const end = Date.parse(row.ends_at);
  const counted = workouts.filter((w) => {
    const time = Date.parse(w.startedAt);
    const rightType = row.workout_type === 'any' || w.type === row.workout_type;
    return rightType && time >= start && time <= end;
  });
  const km = counted.reduce((sum, w) => sum + w.distanceKm, 0);
  return Math.round(km * 100) / 100;
}

// Whole days until the end (0 or less: it has ended)
export function daysLeft(endsAt: string, now: number) {
  return Math.ceil((Date.parse(endsAt) - now) / DAY_MS);
}

// Turns the rows into the challenges the screen shows
export function buildChallenges(
  rows: ChallengeRow[],
  members: MemberRow[],
  myId: string,
  friendNames: Record<string, string>,
  workouts: Workout[],
  now: number,
): Challenge[] {
  return rows.map((row) => {
    const inThis = members.filter((m) => m.challenge_id === row.id);
    const joined = inThis.some((m) => m.user_id === myId);
    const mine = myProgressKm(row, workouts);

    // Team: the others' saved progress plus mine (worked out now, so it is never out of date)
    const othersKm = inThis.filter((m) => m.user_id !== myId).reduce((sum, m) => sum + Number(m.progress_km), 0);
    const progressKm = row.kind === 'team' ? othersKm + (joined ? mine : 0) : mine;

    const friendsJoined = inThis.filter((m) => friendNames[m.user_id] !== undefined).map((m) => friendNames[m.user_id]);

    return {
      id: row.id,
      title: row.title,
      kind: row.kind,
      description: row.description,
      targetKm: Number(row.target_km),
      progressKm: Math.round(progressKm * 10) / 10,
      members: inThis.length,
      friendsJoined,
      daysLeft: daysLeft(row.ends_at, now),
      joined,
    };
  });
}

// Load everything, save my latest progress, and build the list
export async function getChallenges(workouts: Workout[]): Promise<Challenge[]> {
  const myId = await getMyId();

  const { data: rows, error } = await supabase.from('challenges').select('*').order('ends_at');
  if (error) throw new Error(error.message);

  const { data: members, error: membersError } = await supabase
    .from('challenge_members')
    .select('challenge_id, user_id, progress_km');
  if (membersError) throw new Error(membersError.message);

  // My friends' names, to show who joined
  const friendIds = sortFriendships(await fetchFriendships(), myId).friends;
  const friendNames = await fetchNames(friendIds);

  // Save my progress in the challenges I joined, so my team sees it (only when it changed)
  for (const row of rows) {
    const me = members.find((m) => m.challenge_id === row.id && m.user_id === myId);
    const mine = myProgressKm(row, workouts);
    if (me && Number(me.progress_km) !== mine) {
      const { error: updateError } = await supabase
        .from('challenge_members')
        .update({ progress_km: mine })
        .eq('challenge_id', row.id)
        .eq('user_id', myId);
      if (updateError) throw new Error(updateError.message);
      me.progress_km = mine;
    }
  }

  return buildChallenges(rows, members, myId, friendNames, workouts, Date.now());
}

// Join: my row starts at 0 km, and getChallenges saves my real progress straight after
export async function joinChallenge(challengeId: string) {
  const { error } = await supabase.from('challenge_members').insert({ challenge_id: challengeId });
  if (error) throw new Error(error.message);
}

export async function leaveChallenge(challengeId: string) {
  const myId = await getMyId();
  const { error } = await supabase.from('challenge_members').delete().eq('challenge_id', challengeId).eq('user_id', myId);
  if (error) throw new Error(error.message);
}