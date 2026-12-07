// Weather from Open-Meteo: a free weather API that needs no key (Lab 05: fetch).
// Shared by Home, Workout Setup and Workout Summary.
import type { Weather } from '@/data/workouts';

export type HourForecast = Weather & { hour: string };

// The weather is for the BUE campus, El Shorouk
const LATITUDE = 30.1185;
const LONGITUDE = 31.605;
const BASE_URL = 'https://api.open-meteo.com/v1/forecast';

// Open-Meteo sends a weather code (WMO) and the wind speed; the app has four conditions
export function conditionFor(code: number, windKph: number): Weather['condition'] {
  if (code >= 51) return 'rainy'; // drizzle, rain, snow, showers, storms
  if (windKph >= 30) return 'windy';
  if (code >= 2) return 'cloudy'; // partly cloudy, overcast, fog
  return 'sunny'; // clear or mainly clear
}

// The label above each hour: "Now", "+1h", "+2h"…
export function hourLabel(index: number) {
  return index === 0 ? 'Now' : `+${index}h`;
}

// The weather right now
export async function getCurrentWeather(): Promise<Weather> {
  const url = `${BASE_URL}?latitude=${LATITUDE}&longitude=${LONGITUDE}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Error ${res.status}`); // the server answered with an error
  }
  const data = await res.json();
  return {
    tempC: Math.round(data.current.temperature_2m),
    condition: conditionFor(data.current.weather_code, data.current.wind_speed_10m),
  };
}

// The next 5 hours, starting with this hour
export async function getHourlyForecast(): Promise<HourForecast[]> {
  const url = `${BASE_URL}?latitude=${LATITUDE}&longitude=${LONGITUDE}&hourly=temperature_2m,weather_code,wind_speed_10m&forecast_hours=5&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Error ${res.status}`);
  }
  const data = await res.json();

  const hours: HourForecast[] = [];
  for (let i = 0; i < data.hourly.time.length; i++) {
    hours.push({
      hour: hourLabel(i),
      tempC: Math.round(data.hourly.temperature_2m[i]),
      condition: conditionFor(data.hourly.weather_code[i], data.hourly.wind_speed_10m[i]),
    });
  }
  return hours;
}