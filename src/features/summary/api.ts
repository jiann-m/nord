// MODEL for Workout Summary: today's weather (Open-Meteo), the personal-record check
// and the text for the phone's share sheet.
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

// The message for the share sheet, e.g.
// "I just finished a run on Nord" / "5.00 km · 25:00 · 5:00 /km" / "New personal record!" / "18°C · sunny" / "Felt strong"
export function buildShareText(title: string, numbers: string, isRecord: boolean, weatherText: string | null, note: string) {
  const lines = [`I just finished a ${title.toLowerCase()} on Nord`, numbers];
  if (isRecord) lines.push('New personal record!');
  if (weatherText) lines.push(weatherText);
  if (note.trim()) lines.push(`"${note.trim()}"`);
  return lines.join('\n');
}