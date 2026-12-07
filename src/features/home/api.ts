// MODEL for Home: today's weather (Open-Meteo) and the small texts that depend on it.
import type { Weather } from '@/data/workouts';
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