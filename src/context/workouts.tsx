import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import type { Workout } from '@/data/workouts';
import { loadWorkouts, saveWorkouts } from '@/services/storage';
import { fetchMyWorkouts, insertWorkout, updateWorkoutNote, watchUser } from '@/services/workouts';

type WorkoutsValue = {
  workouts: Workout[];
  loading: boolean;
  error: string;
  reload: () => void;
  draft: Workout | null;
  setDraft: (workout: Workout) => void;
  saveDraft: (note: string, keepWeather: boolean) => Promise<void>;
  discardDraft: () => void;
  updateNote: (workoutId: string, note: string) => Promise<void>;
  addWorkout: (workout: Workout) => Promise<void>;
};

const WorkoutsContext = createContext<WorkoutsValue | null>(null);

export function WorkoutsProvider({ children }: PropsWithChildren) {
  const [userId, setUserId] = useState<string | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraftState] = useState<Workout | null>(null);

  // Listen for sign in and sign out; stop listening when the app closes (Lab 06)
  useEffect(() => {
    const stopWatching = watchUser((id) => setUserId(id));
    return stopWatching;
  }, []);

  // When the user changes: load their workouts, or empty the list after sign out
  useEffect(() => {
    if (userId) {
      load(userId);
    } else {
      setWorkouts([]);
      keepOnPhone([]);
    }
  }, [userId]);

  // Keep a copy of the list on the phone, for when there is no internet (Lab 06: AsyncStorage)
  async function keepOnPhone(next: Workout[]) {
    try {
      await saveWorkouts(next);
    } catch (err) {
      console.warn('Could not keep the workouts on the phone', err);
    }
  }

  // Read the user's workouts from Supabase. Without internet, show the copy on the phone.
  async function load(id: string) {
    setLoading(true);
    setError('');
    try {
      const list = await fetchMyWorkouts(id);
      setWorkouts(list);
      keepOnPhone(list);
    } catch (err) {
      console.warn('Could not load the workouts', err);
      setError('Could not load your workouts. Showing the ones saved on this phone.');
      try {
        const saved = await loadWorkouts();
        if (saved) setWorkouts(saved);
      } catch (storageError) {
        console.warn('Could not read the workouts on the phone', storageError);
      }
    } finally {
      setLoading(false);
    }
  }

  function reload() {
    if (userId) load(userId);
  }

  const setDraft = (workout: Workout) => setDraftState(workout);

  // Save the draft in Supabase first. If that fails, the error goes to Workout Summary
  // and the draft stays, so the user can try again.
  async function saveDraft(note: string, keepWeather: boolean) {
    if (!draft) return;
    const saved: Workout = { ...draft, note: note || undefined, weather: keepWeather ? draft.weather : undefined };
    await insertWorkout(saved);
    const next = [saved, ...workouts];
    setWorkouts(next);
    keepOnPhone(next);
    setDraftState(null);
  }

  const discardDraft = () => setDraftState(null);

  // Edit the note of a saved workout: Supabase first, then the list and the copy on the phone.
  // If Supabase fails, the error goes to Workout Details and nothing changes.
  async function updateNote(workoutId: string, note: string) {
    await updateWorkoutNote(workoutId, note);
    const next = workouts.map((w) => (w.id === workoutId ? { ...w, note: note || undefined } : w));
    setWorkouts(next);
    keepOnPhone(next);
  }

  // Save a workout that was not tracked (logged by hand on Home): Supabase first, then the list.
  // The list stays newest first, because the logged workout can be from an earlier day.
  async function addWorkout(workout: Workout) {
    await insertWorkout(workout);
    const next = [workout, ...workouts].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    setWorkouts(next);
    keepOnPhone(next);
  }

  return (
    <WorkoutsContext.Provider value={{ workouts, loading, error, reload, draft, setDraft, saveDraft, discardDraft, updateNote, addWorkout }}>
      {children}
    </WorkoutsContext.Provider>
  );
}

export function useWorkouts() {
  const value = useContext(WorkoutsContext);
  if (!value) throw new Error('useWorkouts must be inside WorkoutsProvider');
  return value;
}