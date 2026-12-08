// Places and directions from Mapbox, with fetch (Lab 05).
// Search Box API: find a place by name, or the name of the spot you tapped.
// Directions API: a walking or cycling route along real streets.
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import type { RoutePoint, WorkoutType } from '@/data/workouts';

export type Place = { id: string; name: string; address: string; latitude: number; longitude: number };
export type StreetRoute = { points: RoutePoint[]; distanceKm: number; minutes: number };

const SEARCH_URL = 'https://api.mapbox.com/search/searchbox/v1';
const DIRECTIONS_URL = 'https://api.mapbox.com/directions/v5/mapbox';

// Validation: a search needs at least 2 letters
export function validQuery(query: string) {
  return query.trim().length >= 2;
}

export function searchUrl(query: string, near?: RoutePoint | null) {
  let url = `${SEARCH_URL}/forward?q=${encodeURIComponent(query.trim())}&limit=6&access_token=${MAPBOX_TOKEN}`;
  if (near) url += `&proximity=${near.longitude},${near.latitude}`;
  return url;
}

export function directionsApiUrl(from: RoutePoint, to: RoutePoint, type: WorkoutType) {
  const profile = type === 'cycling' ? 'cycling' : 'walking';
  return `${DIRECTIONS_URL}/${profile}/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`;
}

type Feature = {
  properties: {
    mapbox_id?: string;
    name?: string;
    full_address?: string;
    place_formatted?: string;
    coordinates: { latitude: number; longitude: number };
  };
};

// The answer of the Search Box API -> our places
export function parsePlaces(json: { features?: Feature[] }): Place[] {
  return (json.features ?? []).map((feature, index) => ({
    id: feature.properties.mapbox_id ?? String(index),
    name: feature.properties.name ?? 'Unnamed place',
    address: feature.properties.full_address ?? feature.properties.place_formatted ?? '',
    latitude: feature.properties.coordinates.latitude,
    longitude: feature.properties.coordinates.longitude,
  }));
}

// The answer of the Directions API -> our route (Mapbox gives [longitude, latitude] pairs)
export function parseRoute(json: { routes?: { distance: number; duration: number; geometry: { coordinates: number[][] } }[] }): StreetRoute {
  const route = json.routes?.[0];
  if (!route) throw new Error('No route found to this place.');
  return {
    points: route.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
    distanceKm: route.distance / 1000,
    minutes: Math.round(route.duration / 60),
  };
}

export async function searchPlaces(query: string, near?: RoutePoint | null): Promise<Place[]> {
  const response = await fetch(searchUrl(query, near));
  if (!response.ok) throw new Error('Could not search for places.');
  return parsePlaces(await response.json());
}

// The name of the exact spot the user tapped on the map
export async function placeAt(point: RoutePoint): Promise<Place> {
  const url = `${SEARCH_URL}/reverse?longitude=${point.longitude}&latitude=${point.latitude}&limit=1&access_token=${MAPBOX_TOKEN}`;
  const fallback: Place = { id: 'pinned', name: 'Pinned location', address: '', ...point };
  try {
    const response = await fetch(url);
    if (!response.ok) return fallback;
    const found = parsePlaces(await response.json())[0];
    // Keep the exact tapped spot, use only the name of the nearest address
    return found ? { ...found, id: 'pinned', latitude: point.latitude, longitude: point.longitude } : fallback;
  } catch {
    return fallback;
  }
}

export async function fetchStreetRoute(from: RoutePoint, to: RoutePoint, type: WorkoutType): Promise<StreetRoute> {
  const response = await fetch(directionsApiUrl(from, to, type));
  if (!response.ok) throw new Error('Could not find a route.');
  return parseRoute(await response.json());
}