// The workouts in Supabase: who is signed in, read my workouts, save one workout, edit its note.
// Used by context/workouts.tsx.
import { supabase } from '@/lib/supabase';
import type { RoutePoint, Weather, Workout, WorkoutType } from '@/data/workouts';

// What one row looks like when it comes back from Supabase
type PointRow = { seq: number; latitude: number; longitude: number; recorded_at: string };
type WeatherRow = { temp_c: number; condition: Weather['condition'] };
type WorkoutRow = {
  id: string;
  type: WorkoutType;
  started_at: string;
  duration_sec: number;
  distance_km: number;
  steps: number;
  calories: number;
  note: string | null;
  weather_snapshots: WeatherRow | WeatherRow[] | null;
  route_points: PointRow[];
};

// Who is signed in? Auth tells us at the start and after every sign in and sign out (Lab 06).
// Returns a function that stops listening (for the useEffect cleanup).
export function watchUser(onChange: (userId: string | null) => void) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    onChange(session ? session.user.id : null);
  });
  return () => data.subscription.unsubscribe();
}

// Turns one row from Supabase into the Workout the screens use
function toWorkout(row: WorkoutRow): Workout {
  // One weather row or none (Supabase may send it as an object or as a list)
  const weatherRow = Array.isArray(row.weather_snapshots) ? row.weather_snapshots[0] : row.weather_snapshots;

  // The GPS points, in the order they were recorded
  const points = [...row.route_points].sort((a, b) => a.seq - b.seq);
  const route: RoutePoint[] = points.map((p) => ({
    latitude: p.latitude,
    longitude: p.longitude,
    timestamp: Date.parse(p.recorded_at),
  }));

  return {
    id: row.id,
    type: row.type,
    startedAt: row.started_at,
    durationSec: row.duration_sec,
    distanceKm: Number(row.distance_km),
    steps: row.steps,
    calories: row.calories,
    route,
    weather: weatherRow ? { tempC: Number(weatherRow.temp_c), condition: weatherRow.condition } : undefined,
    note: row.note ?? undefined,
  };
}

// My workouts, newest first, with their weather and GPS points
export async function fetchMyWorkouts(userId: string): Promise<Workout[]> {
  const { data, error } = await supabase
    .from('workouts')
    .select('*, weather_snapshots(temp_c, condition), route_points(seq, latitude, longitude, recorded_at)')
    .eq('user_id', userId) // the leaderboard rule also lets us read friends' workouts, so keep only mine
    .order('started_at', { ascending: false });
  if (error) throw new Error(error.message);

  const rows: WorkoutRow[] = data;
  return rows.map(toWorkout);
}

// Save one finished workout: the workout, its GPS points and its weather
export async function insertWorkout(workout: Workout) {
  // 1. The workout. upsert on the id the phone made, so sending it twice keeps one row (Lab 06, Part 6)
  const { error } = await supabase.from('workouts').upsert({
    id: workout.id,
    type: workout.type,
    started_at: workout.startedAt,
    duration_sec: workout.durationSec,
    distance_km: workout.distanceKm,
    steps: workout.steps,
    calories: workout.calories,
    note: workout.note ?? null,
  });
  if (error) throw new Error(error.message);

  // 2. The GPS points, numbered in order. ignoreDuplicates: points already sent are skipped.
  if (workout.route.length > 0) {
    const pointRows = workout.route.map((point, index) => ({
      workout_id: workout.id,
      seq: index,
      latitude: point.latitude,
      longitude: point.longitude,
      recorded_at: new Date(point.timestamp ?? Date.parse(workout.startedAt)).toISOString(),
    }));
    const { error: pointsError } = await supabase.from('route_points').upsert(pointRows, { ignoreDuplicates: true });
    if (pointsError) throw new Error(pointsError.message);
  }

  // 3. The weather, if the user kept it
  if (workout.weather) {
    const { error: weatherError } = await supabase.from('weather_snapshots').upsert(
      { workout_id: workout.id, temp_c: workout.weather.tempC, condition: workout.weather.condition },
      { ignoreDuplicates: true },
    );
    if (weatherError) throw new Error(weatherError.message);
  }
}

// Change the note of one of my saved workouts (an empty note is saved as no note)
export async function updateWorkoutNote(workoutId: string, note: string) {
  const { error } = await supabase
    .from('workouts')
    .update({ note: note ? note : null })
    .eq('id', workoutId);
  if (error) throw new Error(error.message);
}