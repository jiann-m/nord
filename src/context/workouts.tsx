import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { WORKOUTS, type Workout } from '@/data/workouts';
import { loadWorkouts, saveWorkouts } from '@/services/storage';

type WorkoutsValue = {
  workouts: Workout[];
  draft: Workout | null;
  setDraft: (workout: Workout) => void;
  saveDraft: (note: string, keepWeather: boolean) => void;
  discardDraft: () => void;
};

const WorkoutsContext = createContext<WorkoutsValue | null>(null);

export function WorkoutsProvider({ children }: PropsWithChildren) {
  // Starts with the demo workouts; the saved list replaces them when it is loaded
  const [workouts, setWorkouts] = useState<Workout[]>(WORKOUTS);
  const [draft, setDraftState] = useState<Workout | null>(null);

  // Read the saved workouts once, when the app opens (Lab 06)
  useEffect(() => {
    async function load() {
      try {
        const saved = await loadWorkouts();
        if (saved) setWorkouts(saved);
      } catch (error) {
        console.warn('Could not load the workouts', error); // the app keeps the demo workouts
      }
    }
    load();
  }, []);

  // Save the whole list on the phone
  async function save(next: Workout[]) {
    try {
      await saveWorkouts(next);
    } catch (error) {
      console.warn('Could not save the workouts', error);
    }
  }

  const setDraft = (workout: Workout) => setDraftState(workout);

  const saveDraft = (note: string, keepWeather: boolean) => {
    if (!draft) return;
    const saved: Workout = { ...draft, note: note || undefined, weather: keepWeather ? draft.weather : undefined };
    const next = [saved, ...workouts];
    setWorkouts(next);
    save(next);
    setDraftState(null);
  };

  const discardDraft = () => setDraftState(null);

  return (
    <WorkoutsContext.Provider value={{ workouts, draft, setDraft, saveDraft, discardDraft }}>
      {children}
    </WorkoutsContext.Provider>
  );
}

export function useWorkouts() {
  const value = useContext(WorkoutsContext);
  if (!value) throw new Error('useWorkouts must be inside WorkoutsProvider');
  return value;
}