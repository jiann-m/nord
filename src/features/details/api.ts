// MODEL for Workout Details: splits from the real GPS times, the share recap and the note check
// for one saved workout.
import type { Workout } from '@/data/workouts';
import { kmBetween } from '@/services/distance';

export type Split = { index: number; km: number; seconds: number };

// The same limit as the note on Workout Summary and in the workouts table
export const NOTE_LIMIT = 140;

// Splits with no GPS times: the time is spread evenly over the distance
function evenSplits(workout: Workout): Split[] {
  const secPerKm = workout.durationSec / workout.distanceKm;
  const splits: Split[] = [];
  let left = workout.distanceKm;
  let index = 1;
  while (left > 0.01) {
    const km = Math.min(1, left);
    splits.push({ index, km, seconds: km * secPerKm });
    left = left - km;
    index = index + 1;
  }
  return splits;
}

// One split per whole km, plus the last part (for example 0.6 km).
// Walks along the GPS points; when a km mark is passed, the time at that mark is worked out
// between the two points around it. A pause counts in the km it happened in.
export function getSplits(workout: Workout): Split[] {
  if (workout.distanceKm <= 0) return [];

  const points = workout.route;
  const hasTimes = points.length > 1 && points.every((p) => p.timestamp !== undefined);
  if (!hasTimes) return evenSplits(workout);

  const splits: Split[] = [];
  let kmSoFar = 0; // distance covered up to the current point
  let splitStartKm = 0; // where the current split started
  let splitStartTime = points[0].timestamp ?? 0;

  for (let i = 1; i < points.length; i++) {
    const piece = kmBetween(points[i - 1], points[i]);
    const t0 = points[i - 1].timestamp ?? 0;
    const t1 = points[i].timestamp ?? 0;

    // This piece may pass one km mark (or more, if the GPS had a gap)
    while (piece > 0 && kmSoFar + piece >= splitStartKm + 1) {
      const needed = splitStartKm + 1 - kmSoFar; // km from points[i - 1] to the mark
      const markTime = t0 + (t1 - t0) * (needed / piece);
      splits.push({ index: splits.length + 1, km: 1, seconds: (markTime - splitStartTime) / 1000 });
      splitStartKm = splitStartKm + 1;
      splitStartTime = markTime;
    }
    kmSoFar = kmSoFar + piece;
  }

  // The last part, shorter than 1 km
  const lastKm = kmSoFar - splitStartKm;
  const lastTime = points[points.length - 1].timestamp ?? 0;
  if (lastKm > 0.01) {
    splits.push({ index: splits.length + 1, km: lastKm, seconds: (lastTime - splitStartTime) / 1000 });
  }
  return splits;
}

// Average speed in km/h
export function averageSpeed(distanceKm: number, durationSec: number) {
  return durationSec > 0 ? distanceKm / (durationSec / 3600) : 0;
}

// The text that is shared (FR8)
export function buildRecap(title: string, date: string, numbers: string, note?: string) {
  const lines = [`My ${title.toLowerCase()} on Nord · ${date}`, numbers];
  if (note) lines.push(`"${note}"`);
  return lines.join('\n');
}

// Checks the edited note. An empty note is allowed: it removes the note.
export function validateNote(text: string) {
  const note = text.trim();
  if (note.length > NOTE_LIMIT) return `The note can be at most ${NOTE_LIMIT} characters (${note.length} now)`;
  return '';
}