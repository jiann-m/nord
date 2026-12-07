import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { START_GOALS, START_PROFILE, type Goals, type Profile } from '@/data/profile';
import { loadGoals, loadProfile, saveGoals, saveProfile } from '@/services/storage';

type ProfileValue = {
  profile: Profile;
  goals: Goals;
  updateProfile: (changes: Partial<Profile>) => void;
  updateGoals: (goals: Goals) => void;
};

const ProfileContext = createContext<ProfileValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  // Start with the defaults; the saved values replace them when they are loaded
  const [profile, setProfile] = useState<Profile>(START_PROFILE);
  const [goals, setGoals] = useState<Goals>(START_GOALS);

  // Read the saved profile and goals once, when the app opens (Lab 06)
  useEffect(() => {
    async function load() {
      try {
        const savedProfile = await loadProfile();
        if (savedProfile) setProfile(savedProfile);
        const savedGoals = await loadGoals();
        if (savedGoals) setGoals(savedGoals);
      } catch (error) {
        console.warn('Could not load the profile', error); // the app keeps the defaults
      }
    }
    load();
  }, []);

  async function updateProfile(changes: Partial<Profile>) {
    const next = { ...profile, ...changes };
    setProfile(next);
    try {
      await saveProfile(next);
    } catch (error) {
      console.warn('Could not save the profile', error);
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