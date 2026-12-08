// MODEL for Live Tracking: the real GPS (expo-location), the step sensor (expo-sensors)
// and the rules that turn them into distance, steps and calories.
import * as Location from 'expo-location';
import { Pedometer } from 'expo-sensors';
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import { fetchRoutePoints } from '@/services/routes';
import { fetchStreetRoute } from '@/services/places';

// MET value and steps per km for each workout type
const MET = { running: 9.8, walking: 3.5, cycling: 7.5 };
const STEPS_PER_KM = { running: 1200, walking: 1330, cycling: 0 };

// GPS points less accurate than this (in metres) are ignored, so the line does not jump around
const MAX_ACCURACY_M = 30;

// The route chosen in Workout Setup, drawn as a guide to follow (empty if none was chosen)
export async function guideFor(routeId?: string): Promise<RoutePoint[]> {
  if (!routeId) return [];
  return fetchRoutePoints(routeId);
}

// A route along real streets from where you are to the place picked in Workout Setup (Mapbox Directions)
export async function streetRouteTo(from: RoutePoint, to: RoutePoint, type: WorkoutType): Promise<RoutePoint[]> {
  const route = await fetchStreetRoute(from, to, type);
  return route.points;
}

// Distance between two points in km (haversine formula)
export function kmBetween(a: RoutePoint, b: RoutePoint) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Calories = MET x body weight (kg) x hours
export function caloriesFor(type: WorkoutType, elapsedSec: number, weightKg: number) {
  return Math.round(MET[type] * weightKg * (elapsedSec / 3600));
}

// Steps worked out from the distance, for phones without a step sensor
export function estimateSteps(type: WorkoutType, distanceKm: number) {
  return Math.round(distanceKm * STEPS_PER_KM[type]);
}

// GPS speed is in metres per second (or null): turn it into km/h
export function speedKmh(metresPerSecond: number | null) {
  if (metresPerSecond === null || metresPerSecond < 0) return 0;
  return metresPerSecond * 3.6;
}

// Start the GPS. onPoint runs with every new, accurate point.
// Returns the subscription: call .remove() to stop the GPS.
export async function startGps(
  onPoint: (point: RoutePoint, speedMs: number | null) => void,
  onError: (message: string) => void,
) {
  return Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 5 },
    (location) => {
      const accuracy = location.coords.accuracy;
      if (accuracy !== null && accuracy > MAX_ACCURACY_M) return;
      onPoint(
        { latitude: location.coords.latitude, longitude: location.coords.longitude, timestamp: location.timestamp },
        location.coords.speed,
      );
    },
    (reason) => onError(reason),
  );
}

// Start the step sensor. onSteps gets the steps counted since it started.
// Returns the subscription, or null if this phone has no step sensor or the user said no.
export async function startSteps(onSteps: (steps: number) => void) {
  const available = await Pedometer.isAvailableAsync();
  if (!available) return null;
  const permission = await Pedometer.requestPermissionsAsync();
  if (!permission.granted) return null;
  return Pedometer.watchStepCount((result) => onSteps(result.steps));
}