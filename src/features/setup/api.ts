// MODEL for Workout Setup: the hourly forecast (Open-Meteo), the suggested routes and their
// points (Supabase), the Google Maps link for directions to the start of a route,
// and the place picked on the 3D map (Mapbox search and street routes).
import * as Location from 'expo-location';
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import { fetchStreetRoute } from '@/services/places';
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
// ---------- Pick a place on the 3D map (Mapbox) ----------
export { placeAt, searchPlaces, validQuery, type Place } from '@/services/places';

// Where the phone is now (asks for the location permission first, like Lab 07's camera)
export async function currentPosition(): Promise<RoutePoint> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Allow the location to start from where you are.');
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

// The street route from you to the picked place, for the preview
export async function routeToPlace(from: RoutePoint, to: RoutePoint, type: WorkoutType) {
  return fetchStreetRoute(from, to, type);
}