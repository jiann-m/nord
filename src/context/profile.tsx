import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { START_GOALS, START_PROFILE, type Goals, type Profile } from '@/data/profile';
import { fetchMyProfile, saveMyProfile } from '@/services/profiles';
import { loadGoals, loadProfile, saveGoals, saveProfile } from '@/services/storage';
import { watchUser } from '@/services/workouts';

type ProfileValue = {
  profile: Profile;
  goals: Goals;
  // Saves on the phone and in Supabase; resolves to false if Supabase could not be reached
  updateProfile: (changes: Partial<Profile>) => Promise<boolean>;
  updateGoals: (goals: Goals) => void;
};

const ProfileContext = createContext<ProfileValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  const [userId, setUserId] = useState<string | null>(null);
  // Start with the defaults; the saved values replace them when they are loaded
  const [profile, setProfile] = useState<Profile>(START_PROFILE);
  const [goals, setGoals] = useState<Goals>(START_GOALS);

  // Listen for sign in and sign out (Lab 06), like the workouts
  useEffect(() => {
    const stopWatching = watchUser((id) => setUserId(id));
    return stopWatching;
  }, []);

  // Read the saved goals once, when the app opens (Lab 06). Step 9 moves the goals to Supabase.
  useEffect(() => {
    async function load() {
      try {
        const savedGoals = await loadGoals();
        if (savedGoals) setGoals(savedGoals);
      } catch (error) {
        console.warn('Could not load the goals', error);
      }
    }
    load();
  }, []);

  // When the user changes: load their profile, or go back to the defaults after sign out
  useEffect(() => {
    if (userId) {
      loadForUser(userId);
    } else {
      setProfile(START_PROFILE);
      keepOnPhone(START_PROFILE);
    }
  }, [userId]);

  // Keep a copy on the phone, for when there is no internet
  async function keepOnPhone(next: Profile) {
    try {
      await saveProfile(next);
    } catch (error) {
      console.warn('Could not keep the profile on the phone', error);
    }
  }

  // Supabase first; without internet, the copy on the phone
  async function loadForUser(id: string) {
    try {
      const mine = await fetchMyProfile(id);
      if (mine) {
        setProfile(mine);
        keepOnPhone(mine);
      }
    } catch (error) {
      console.warn('Could not load the profile', error);
      try {
        const saved = await loadProfile();
        if (saved) setProfile(saved);
      } catch (storageError) {
        console.warn('Could not read the profile on the phone', storageError);
      }
    }
  }

  async function updateProfile(changes: Partial<Profile>) {
    const next = { ...profile, ...changes };
    setProfile(next);
    keepOnPhone(next);
    if (!userId) return false;
    try {
      await saveMyProfile(userId, next);
      return true;
    } catch (error) {
      console.warn('Could not save the profile', error);
      return false;
    }
  }

  async function updateGoals(next: Goals) {
    setGoals(next);
    try {
      await saveGoals(next);
    } catch (error) {
      console.warn('Could not save the goals', error);
    }
  }

  return (
    <ProfileContext.Provider value={{ profile, goals, updateProfile, updateGoals }}>{children}</ProfileContext.Provider>
  );
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile must be inside ProfileProvider');
  return value;
}