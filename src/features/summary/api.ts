// MODEL for Workout Summary: today's weather (Open-Meteo) and the personal-record check.
import type { Workout } from '@/data/workouts';
import { getCurrentWeather } from '@/services/weather';

export const NOTE_LIMIT = 140;

export async function getTodayWeather() {
  return getCurrentWeather();
}

// A new record = longer than every saved workout of the same type
export function isLongestOfType(draft: Workout, saved: Workout[]) {
  const sameType = saved.filter((w) => w.type === draft.type);
  return sameType.every((w) => draft.distanceKm > w.distanceKm);
}

// Average speed in km/h
export function averageSpeed(distanceKm: number, durationSec: number) {
  return durationSec > 0 ? distanceKm / (durationSec / 3600) : 0;
}