// A friend on the leaderboard. Phase 2: built from the friendships, profiles and workouts tables.
export type Friend = {
  id: string;
  name: string;
  weekKm: number; // distance in the last 7 days
  monthKm: number; // distance in the last 4 weeks
};