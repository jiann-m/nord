// The suggested routes, from the suggested_routes table in Supabase.
// Shared by Workout Setup (the list) and Live Tracking (the guide line on the map).
import { supabase } from '@/lib/supabase';
import type { RoutePoint, WorkoutType } from '@/data/workouts';

export type SuggestedRoute = { id: string; name: string; distanceKm: number; types: WorkoutType[] };

// Every suggested route, shortest first
export async function fetchSuggestedRoutes(): Promise<SuggestedRoute[]> {
  const { data, error } = await supabase
    .from('suggested_routes')
    .select('id, name, distance_km, workout_types')
    .order('distance_km');
  if (error) throw new Error(error.message);

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    distanceKm: Number(row.distance_km),
    types: row.workout_types,
  }));
}

// The points of one route, to draw it on the map
export async function fetchRoutePoints(routeId: string): Promise<RoutePoint[]> {
  const { data, error } = await supabase.from('suggested_routes').select('points').eq('id', routeId).single();
  if (error) throw new Error(error.message);
  return data.points;
}