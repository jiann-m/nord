// MODEL for Workout Setup: the hourly forecast (Open-Meteo), the suggested routes and their
// points (Supabase), and the Google Maps link for directions to the start of a route.
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import { fetchRoutePoints, fetchSuggestedRoutes, type SuggestedRoute } from '@/services/routes';
import { getHourlyForecast, type HourForecast } from '@/services/weather';

export type { HourForecast, SuggestedRoute };

export async function getForecast() {
  return getHourlyForecast();
}

export async function getRoutes() {
  return fetchSuggestedRoutes();
}

// The points of one route, for the preview map
export async function getRoutePoints(routeId: string) {
  return fetchRoutePoints(routeId);
}

// Only the routes made for this workout type
export function routesFor(routes: SuggestedRoute[], type: WorkoutType) {
  return routes.filter((route) => route.types.includes(type));
}

// A Google Maps link with directions from where you are to the start of the route.
// It opens the Google Maps app if the phone has it, or Google Maps in the browser.
export function directionsUrl(start: RoutePoint, type: WorkoutType) {
  const mode = type === 'cycling' ? 'bicycling' : 'walking';
  return `https://www.google.com/maps/dir/?api=1&destination=${start.latitude},${start.longitude}&travelmode=${mode}`;
}