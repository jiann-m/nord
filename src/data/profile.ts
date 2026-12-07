export type Units = 'metric' | 'imperial';

export type Profile = {
  name: string;
  email: string;
  ageYears: number;
  weightKg: number;
  heightCm: number;
  units: Units;
};

export type Goals = {
  dailySteps: number;
  weeklyDistanceKm: number;
};

// Before the profile is loaded (and after sign out): the same defaults as the profiles table
export const START_PROFILE: Profile = {
  name: '',
  email: '',
  ageYears: 20,
  weightKg: 70,
  heightCm: 170,
  units: 'metric',
};

export const START_GOALS: Goals = { dailySteps: 10000, weeklyDistanceKm: 40 };