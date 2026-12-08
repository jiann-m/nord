// MODEL for Home: today's weather (Open-Meteo), the small texts that depend on it,
// the rules for logging a workout without GPS, and the weekly plan from the body details.
import type { Weather, Workout, WorkoutType } from '@/data/workouts';
import { daysAgo } from '@/services/activity';
import { getCurrentWeather } from '@/services/weather';

export async function getWeather(): Promise<Weather> {
  return getCurrentWeather();
}

// Icon for each weather condition (Ionicons names)
export const WEATHER_ICONS = { sunny: 'sunny', cloudy: 'cloudy', windy: 'flag', rainy: 'rainy' } as const;

export function weatherAdvice(weather: Weather) {
  if (weather.condition === 'rainy') return 'Rain expected. Bring a jacket or try a shorter route.';
  if (weather.tempC >= 32) return 'It is hot. Go early or late and drink water.';
  if (weather.condition === 'windy') return 'Windy today. Cycling will feel harder.';
  return 'Good conditions for a workout.';
}

export function greeting(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// ---------- Log a workout without GPS (treadmill, or forgot to start Nord) ----------

// What the user typed in the form (text fields stay text until they are checked)
export type ManualInput = { type: WorkoutType; distance: string; minutes: string; date: string };
export type ManualErrors = { distance: string; minutes: string; date: string };

const DAY_MS = 24 * 60 * 60 * 1000;
export const OLDEST_DAYS = 30; // only the last 30 days can be logged

// Faster than this is not possible for a person, so the distance or time must be wrong (km/h)
const TOP_SPEED = { running: 25, walking: 9, cycling: 60 };
const VERB = { running: 'run', walking: 'walk', cycling: 'ride' };

// A date as text, like 2026-12-08 (the format the date field uses)
export function dateText(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Reads "2026-12-08" as midnight of that day, or null if it is not a real date
export function parseDate(text: string) {
  const parts = text.trim().split('-');
  if (parts.length !== 3 || parts[0].length !== 4) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const date = new Date(year, month - 1, day);
  // new Date(2026, 1, 31) quietly becomes 3 March, so check it is still the same day
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

// Checks every field and returns one message per field ('' = fine)
export function validateManualWorkout(input: ManualInput, now: Date): ManualErrors {
  const errors = { distance: '', minutes: '', date: '' };

  const km = Number(input.distance);
  if (!input.distance.trim() || Number.isNaN(km)) errors.distance = 'Enter the distance in km';
  else if (km < 0.1 || km > 100) errors.distance = 'Distance must be between 0.1 and 100 km';

  const minutes = Number(input.minutes);
  if (!input.minutes.trim() || !Number.isInteger(minutes)) errors.minutes = 'Enter the time in whole minutes';
  else if (minutes < 1 || minutes > 600) errors.minutes = 'Time must be between 1 and 600 minutes';

  const day = parseDate(input.date);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (!day) errors.date = 'Write the date like 2026-12-08';
  else if (day.getTime() > today.getTime()) errors.date = 'The date cannot be in the future';
  else if (today.getTime() - day.getTime() > OLDEST_DAYS * DAY_MS) errors.date = `Only the last ${OLDEST_DAYS} days can be logged`;

  // Both numbers look fine: is the speed possible?
  if (!errors.distance && !errors.minutes) {
    const speed = km / (minutes / 60);
    if (speed > TOP_SPEED[input.type]) {
      errors.distance = `That is faster than anyone can ${VERB[input.type]}. Check the distance or the time.`;
    }
  }
  return errors;
}

export function hasErrors(errors: ManualErrors) {
  return errors.distance !== '' || errors.minutes !== '' || errors.date !== '';
}

// Turns a checked form into a workout. No GPS and no step sensor, so no route, steps or calories.
export function buildManualWorkout(input: ManualInput, id: string, now: Date): Workout {
  const durationSec = Number(input.minutes) * 60;
  // Started at noon that day; for today, if noon has not come yet, it ended just now
  const start = parseDate(input.date) ?? new Date(now);
  start.setHours(12, 0, 0, 0);
  if (start.getTime() + durationSec * 1000 > now.getTime()) {
    start.setTime(now.getTime() - durationSec * 1000);
  }
  return {
    id,
    type: input.type,
    startedAt: start.toISOString(),
    durationSec,
    distanceKm: Math.round(Number(input.distance) * 100) / 100,
    steps: 0,
    calories: 0,
    route: [],
    note: 'Logged without GPS',
  };
}

// ---------- Suggested for you: a weekly plan from the body details ----------

export type BodyGroup = 'Underweight' | 'Healthy' | 'Overweight' | 'Obese';

export type Suggestion = {
  group: BodyGroup;
  workout: WorkoutType;
  minutesPerWeek: number;
  tip: string;
};

// The WHO BMI groups. BMI = weight (kg) / height (m)²
export function bodyGroup(weightKg: number, heightCm: number): BodyGroup {
  const heightM = heightCm / 100;
  const value = weightKg / (heightM * heightM);
  if (value < 18.5) return 'Underweight';
  if (value < 25) return 'Healthy';
  if (value < 30) return 'Overweight';
  return 'Obese';
}

// The best workout and how many minutes a week, from the age and the body group.
// Minutes follow the WHO advice: 60 a day under 18, 150 a week for adults,
// up to 300 a week when the goal is to lose weight.
export function suggestPlan(ageYears: number, weightKg: number, heightCm: number): Suggestion {
  const group = bodyGroup(weightKg, heightCm);

  let workout: WorkoutType = 'running';
  let tip = 'Mix easy runs with one faster run a week.';
  if (group === 'Underweight') {
    workout = 'walking';
    tip = 'Keep workouts light and eat enough to build strength.';
  } else if (group === 'Overweight') {
    workout = 'cycling';
    tip = 'Cycling is easy on the knees. Add a few minutes each week.';
  } else if (group === 'Obese') {
    workout = 'walking';
    tip = 'Start with short daily walks and build up slowly.';
  }

  // 65 and over: walking for everyone, it is safe and keeps the balance
  if (ageYears >= 65) {
    workout = 'walking';
    tip = 'Walk most days and add balance exercises.';
  }

  let minutesPerWeek = 150;
  if (ageYears < 18) minutesPerWeek = 420;
  else if (group === 'Overweight' || group === 'Obese') minutesPerWeek = 300;

  return { group, workout, minutesPerWeek, tip };
}

// Minutes of exercise in the last 7 days (today included)
export function weekMinutes(workouts: Workout[]) {
  const seconds = workouts.filter((w) => daysAgo(w.startedAt) < 7).reduce((sum, w) => sum + w.durationSec, 0);
  return Math.round(seconds / 60);
}