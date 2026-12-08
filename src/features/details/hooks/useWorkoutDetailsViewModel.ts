import { useState } from 'react';
import { Share } from 'react-native';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import { formatDate, formatDistance, formatDuration, formatPace } from '@/services/format';
import { NOTE_LIMIT, averageSpeed, buildRecap, getSplits, validateNote } from '../api';

// VIEW-MODEL: one saved workout, ready to show, the share action and the edit-note form.
export function useWorkoutDetailsViewModel(workoutId: string) {
  const { workouts, loading, updateNote } = useWorkouts();
  const { profile } = useProfile();
  const [shareMessage, setShareMessage] = useState('');
  // The edit-note form
  const [editing, setEditing] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const workout = workouts.find((w) => w.id === workoutId);

  // Not found: still loading the list from Supabase, or the workout is gone
  if (!workout) {
    return { found: false as const, loading };
  }

  const title = workout.type.charAt(0).toUpperCase() + workout.type.slice(1);
  const date = formatDate(workout.startedAt);
  const time = new Date(workout.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const distance = formatDistance(workout.distanceKm, profile.units);
  const duration = formatDuration(workout.durationSec);
  const pace = formatPace(workout.durationSec, workout.distanceKm, profile.units);

  const splits = getSplits(workout).map((split) => ({
    index: split.index,
    label: split.km < 1 ? `Last ${split.km.toFixed(1)} km` : `Km ${split.index}`,
    time: formatDuration(split.seconds),
    share: split.km, // a full km fills the bar, a part fills part of it
  }));

  async function share() {
    setShareMessage('');
    try {
      await Share.share({ message: buildRecap(title, date, `${distance} · ${duration} · ${pace}`, workout?.note) });
    } catch {
      setShareMessage('Sharing is not available on this device.');
    }
  }

  // Open the form with the current note in it
  function startEditing() {
    setNoteText(workout?.note ?? '');
    setNoteError('');
    setEditing(true);
  }

  // Check while typing, so the error shows straight away
  function changeNote(text: string) {
    setNoteText(text);
    setNoteError(validateNote(text));
  }

  function cancelEditing() {
    setEditing(false);
    setNoteError('');
  }

  async function saveNote() {
    const message = validateNote(noteText);
    setNoteError(message);
    if (message) return;

    setSavingNote(true);
    try {
      await updateNote(workoutId, noteText.trim());
      setEditing(false);
    } catch (error) {
      console.warn('Could not save the note', error);
      setNoteError('Could not save the note. Check your internet and try again.');
    } finally {
      setSavingNote(false);
    }
  }

  const noteChanged = noteText.trim() !== (workout.note ?? '');

  return {
    found: true as const,
    title,
    subtitle: `${date} · ${time}`,
    route: workout.route,
    tiles: [
      { label: 'Distance', value: distance },
      { label: 'Time', value: duration },
      { label: 'Pace', value: pace },
      { label: 'Avg speed', value: `${averageSpeed(workout.distanceKm, workout.durationSec).toFixed(1)} km/h` },
      { label: 'Calories', value: `${workout.calories} kcal` },
      { label: 'Steps', value: workout.steps.toLocaleString() },
    ],
    splits,
    weatherText: workout.weather ? `${workout.weather.tempC}°C · ${workout.weather.condition}` : null,
    note: workout.note ? workout.note : null,
    share,
    shareMessage,
    // The edit-note form
    editing,
    noteText,
    noteCount: `${noteText.trim().length} / ${NOTE_LIMIT}`,
    noteTooLong: noteText.trim().length > NOTE_LIMIT,
    noteError,
    savingNote,
    canSaveNote: noteChanged && !savingNote && validateNote(noteText) === '',
    startEditing,
    changeNote,
    cancelEditing,
    saveNote,
  };
}