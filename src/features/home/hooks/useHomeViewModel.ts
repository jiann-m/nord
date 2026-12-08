import { useEffect, useState } from 'react';
import * as Crypto from 'expo-crypto';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import type { Weather, WorkoutType } from '@/data/workouts';
import { currentStreak, todaySteps, weekDistanceKm } from '@/services/activity';
import { formatDate, formatDistance, formatDuration } from '@/services/format';
import {
  WEATHER_ICONS, buildManualWorkout, dateText, getWeather, greeting, hasErrors, suggestPlan, validateManualWorkout,
  weatherAdvice, weekMinutes,
} from '../api';

const NO_ERRORS = { distance: '', minutes: '', date: '' };

// VIEW-MODEL: greeting, streak, goal progress, weather (with its own loading / error), the last workout
// and the form to log a workout without GPS.
export function useHomeViewModel() {
  const { profile, goals } = useProfile();
  const { workouts, loading: workoutsLoading, addWorkout } = useWorkouts();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState('');
  // The log-a-workout form
  const [formOpen, setFormOpen] = useState(false);
  const [type, setType] = useState<WorkoutType>('running');
  const [distance, setDistance] = useState('');
  const [minutes, setMinutes] = useState('');
  const [date, setDate] = useState(dateText(new Date()));
  const [errors, setErrors] = useState(NO_ERRORS);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedText, setSavedText] = useState('');

  async function loadWeather() {
    setWeatherLoading(true);
    setWeatherError('');
    try {
      setWeather(await getWeather());
    } catch {
      setWeatherError('Could not load the weather.');
    } finally {
      setWeatherLoading(false);
    }
  }

  // Load the weather once, when Home opens
  useEffect(() => {
    loadWeather();
  }, []);

  // Open an empty form (today's date already filled in)
  function openForm() {
    setType('running');
    setDistance('');
    setMinutes('');
    setDate(dateText(new Date()));
    setErrors(NO_ERRORS);
    setSaveError('');
    setSavedText('');
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
  }

  // Typing in a field hides that field's error until Save is pressed again
  function changeDistance(text: string) {
    setDistance(text);
    setErrors({ ...errors, distance: '' });
  }
  function changeMinutes(text: string) {
    setMinutes(text);
    setErrors({ ...errors, minutes: '' });
  }
  function changeDate(text: string) {
    setDate(text);
    setErrors({ ...errors, date: '' });
  }

  async function saveManual() {
    const input = { type, distance, minutes, date };
    const next = validateManualWorkout(input, new Date());
    setErrors(next);
    if (hasErrors(next)) return;

    setSaving(true);
    setSaveError('');
    try {
      await addWorkout(buildManualWorkout(input, Crypto.randomUUID(), new Date()));
      setFormOpen(false);
      setSavedText('Saved. You can find it in History.');
    } catch (error) {
      console.warn('Could not save the workout', error);
      setSaveError('Could not save the workout. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  // Suggested for you: the plan from the saved body details, and how much of it is done this week
  const plan = suggestPlan(profile.ageYears, profile.weightKg, profile.heightCm);
  const minutesDone = weekMinutes(workouts);

  const now = new Date();
  const firstName = profile.name.split(' ')[0];
  const streak = currentStreak(workouts);
  const steps = todaySteps(workouts);
  const km = weekDistanceKm(workouts);

  // Newest workout first (the list is not trusted to be in order)
  const latest = [...workouts].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];

  return {
    dateText: now.toDateString(),
    title: `${greeting(now.getHours())}, ${firstName}`,
    streakText: streak > 0 ? `${streak}-day streak` : 'Start a streak today',
    suggestion: {
      workout: plan.workout.charAt(0).toUpperCase() + plan.workout.slice(1),
      basedOn: `From your body details (BMI group: ${plan.group})`,
      progress: minutesDone / plan.minutesPerWeek,
      caption: `${minutesDone} of ${plan.minutesPerWeek} minutes this week`,
      tip: plan.tip,
    },
    stepsProgress: steps / goals.dailySteps,
    stepsCaption: `${steps.toLocaleString()} of ${goals.dailySteps.toLocaleString()} steps`,
    distanceProgress: km / goals.weeklyDistanceKm,
    distanceCaption: `${formatDistance(km, profile.units)} of ${formatDistance(goals.weeklyDistanceKm, profile.units)}`,
    workoutsLoading,
    weatherLoading,
    weatherError,
    retryWeather: loadWeather,
    weatherIcon: weather ? WEATHER_ICONS[weather.condition] : null,
    weatherText: weather ? `${weather.tempC}°C · ${weather.condition}` : '',
    weatherAdvice: weather ? weatherAdvice(weather) : '',
    lastWorkout: latest
      ? {
          id: latest.id,
          title: latest.type.charAt(0).toUpperCase() + latest.type.slice(1),
          date: formatDate(latest.startedAt),
          numbers: `${formatDistance(latest.distanceKm, profile.units)} · ${formatDuration(latest.durationSec)}`,
        }
      : null,
    // The log-a-workout form
    formOpen, type, distance, minutes, date, errors, saving, saveError, savedText,
    openForm, closeForm, setType, changeDistance, changeMinutes, changeDate, saveManual,
  };
}