import { useEffect, useState } from 'react';
import { Share } from 'react-native';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import type { Weather } from '@/data/workouts';
import { formatDistance, formatDuration, formatPace } from '@/services/format';
import { NOTE_LIMIT, averageSpeed, buildShareText, getTodayWeather, isLongestOfType } from '../api';

// VIEW-MODEL: the finished workout (the draft), the weather and note choices, share, save / discard.
export function useWorkoutSummaryViewModel(onSaved: () => void, onDiscarded: () => void) {
  const { draft, setDraft, saveDraft, discardDraft, workouts } = useWorkouts();
  const { profile } = useProfile();
  const [note, setNote] = useState('');
  const [attachWeather, setAttachWeather] = useState(true);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherError, setWeatherError] = useState('');
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [shareMessage, setShareMessage] = useState('');

  async function loadWeather() {
    setWeatherError('');
    try {
      const today = await getTodayWeather();
      setWeather(today);
      // Keep the weather on the draft, so saveDraft can attach it
      if (draft) setDraft({ ...draft, weather: today });
    } catch {
      setWeatherError('Weather is not available right now.');
    }
  }

  // Load the weather once, when the screen opens
  useEffect(() => {
    loadWeather();
  }, []);

  // Save in Supabase. If it fails, the workout stays here so the user can try again.
  async function save() {
    setSaving(true);
    setSaveError('');
    try {
      await saveDraft(note.trim(), attachWeather && weather !== null);
      onSaved();
    } catch (error) {
      console.warn('Could not save the workout', error);
      setSaveError('Could not save the workout. Check your internet and try again.');
      setSaving(false);
    }
  }

  // Discard asks first (second tap confirms)
  function discard() {
    if (!confirmingDiscard) {
      setConfirmingDiscard(true);
      return;
    }
    discardDraft();
    onDiscarded();
  }

  if (!draft) {
    return { hasDraft: false as const };
  }

  const title = draft.type.charAt(0).toUpperCase() + draft.type.slice(1);
  const isRecord = draft.distanceKm > 0 && isLongestOfType(draft, workouts);
  const distance = formatDistance(draft.distanceKm, profile.units);
  const duration = formatDuration(draft.durationSec);
  const pace = formatPace(draft.durationSec, draft.distanceKm, profile.units);
  const weatherText = weather ? `${weather.tempC}°C · ${weather.condition}` : null;

  // Open the phone's share sheet (inter-app communication): WhatsApp, Messages, Notes…
  async function share() {
    setShareMessage('');
    try {
      await Share.share({ message: buildShareText(title, `${distance} · ${duration} · ${pace}`, isRecord, weatherText, note) });
    } catch {
      setShareMessage('Sharing is not available on this device.');
    }
  }

  return {
    hasDraft: true as const,
    route: draft.route,
    title,
    isRecord,
    tiles: [
      { label: 'Distance', value: distance },
      { label: 'Time', value: duration },
      { label: 'Pace', value: pace },
      { label: 'Avg speed', value: `${averageSpeed(draft.distanceKm, draft.durationSec).toFixed(1)} km/h` },
      { label: 'Calories', value: `${draft.calories} kcal` },
      { label: 'Steps', value: draft.steps.toLocaleString() },
    ],
    weatherText: weatherText || weatherError || 'Checking the weather…',
    weatherReady: weather !== null,
    attachWeather, setAttachWeather,
    note, setNote, noteCount: `${note.length} / ${NOTE_LIMIT}`, noteLimit: NOTE_LIMIT,
    confirmingDiscard, saving, saveError, save, discard, share, shareMessage,
  };
}