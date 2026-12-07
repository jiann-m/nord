import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { START_GOALS, START_PROFILE, type Goals, type Profile } from '@/data/profile';
import { fetchMyGoals, saveMyGoals } from '@/services/goals';
import { fetchMyProfile, saveMyProfile } from '@/services/profiles';
import { loadGoals, loadProfile, saveGoals, saveProfile } from '@/services/storage';
import { watchUser } from '@/services/workouts';

type ProfileValue = {
  profile: Profile;
  goals: Goals;
  // Both save on the phone and in Supabase; they resolve to false if Supabase could not be reached
  updateProfile: (changes: Partial<Profile>) => Promise<boolean>;
  updateGoals: (goals: Goals) => Promise<boolean>;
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

  // When the user changes: load their profile and goals, or go back to the defaults after sign out
  useEffect(() => {
    if (userId) {
      loadProfileFor(userId);
      loadGoalsFor(userId);
    } else {
      setProfile(START_PROFILE);
      keepProfileOnPhone(START_PROFILE);
      setGoals(START_GOALS);
      keepGoalsOnPhone(START_GOALS);
    }
  }, [userId]);

  // Keep copies on the phone, for when there is no internet
  async function keepProfileOnPhone(next: Profile) {
    try {
      await saveProfile(next);
    } catch (error) {
      console.warn('Could not keep the profile on the phone', error);
    }
  }

  async function keepGoalsOnPhone(next: Goals) {
    try {
      await saveGoals(next);
    } catch (error) {
      console.warn('Could not keep the goals on the phone', error);
    }
  }

  // Supabase first; without internet, the copy on the phone
  async function loadProfileFor(id: string) {
    try {
      const mine = await fetchMyProfile(id);
      if (mine) {
        setProfile(mine);
        keepProfileOnPhone(mine);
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

  // The same for the goals. No row yet means this user has not saved goals: use the defaults.
  async function loadGoalsFor(id: string) {
    try {
      const mine = await fetchMyGoals(id);
      const next = mine ? mine : START_GOALS;
      setGoals(next);
      keepGoalsOnPhone(next);
    } catch (error) {
      console.warn('Could not load the goals', error);
      try {
        const saved = await loadGoals();
        if (saved) setGoals(saved);
      } catch (storageError) {
        console.warn('Could not read the goals on the phone', storageError);
      }
    }
  }

  async function updateProfile(changes: Partial<Profile>) {
    const next = { ...profile, ...changes };
    setProfile(next);
    keepProfileOnPhone(next);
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
    keepGoalsOnPhone(next);
    if (!userId) return false;
    try {
      await saveMyGoals(userId, next);
      return true;
    } catch (error) {
      console.warn('Could not save the goals', error);
      return false;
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