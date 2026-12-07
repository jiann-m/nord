// MODEL for Workout Setup: the hourly forecast (Open-Meteo) and the suggested routes (Supabase).
import type { WorkoutType } from '@/data/workouts';
import { fetchSuggestedRoutes, type SuggestedRoute } from '@/services/routes';
import { getHourlyForecast, type HourForecast } from '@/services/weather';

export type { HourForecast, SuggestedRoute };

export async function getForecast() {
  return getHourlyForecast();
}

export async function getRoutes() {
  return fetchSuggestedRoutes();
}

// Only the routes made for this workout type
export function routesFor(routes: SuggestedRoute[], type: WorkoutType) {
  return routes.filter((route) => route.types.includes(type));
}