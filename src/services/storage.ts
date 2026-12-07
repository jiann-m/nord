import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Goals, Profile } from '@/data/profile';
import type { Workout } from '@/data/workouts';

// One key for each thing we save
const WORKOUTS_KEY = 'nord.workouts';
const PROFILE_KEY = 'nord.profile';
const GOALS_KEY = 'nord.goals';

// 1. Workouts: the saved list, or null when nothing is saved yet
export async function loadWorkouts(): Promise<Workout[] | null> {
  const text = await AsyncStorage.getItem(WORKOUTS_KEY);
  return text ? JSON.parse(text) : null;
}

export async function saveWorkouts(workouts: Workout[]) {
  await AsyncStorage.setItem(WORKOUTS_KEY, JSON.stringify(workouts));
}

// 2. Profile: the saved profile, or null when nothing is saved yet
export async function loadProfile(): Promise<Profile | null> {
  const text = await AsyncStorage.getItem(PROFILE_KEY);
  return text ? JSON.parse(text) : null;
}

export async function saveProfile(profile: Profile) {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

// 3. Goals: the saved goals, or null when nothing is saved yet
export async function loadGoals(): Promise<Goals | null> {
  const text = await AsyncStorage.getItem(GOALS_KEY);
  return text ? JSON.parse(text) : null;
}

export async function saveGoals(goals: Goals) {
  await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}