// The signed-in user's goals in Supabase (the goals table, one row per user). Used by context/profile.tsx.
import { supabase } from '@/lib/supabase';
import type { Goals } from '@/data/profile';

// My goals, or null if I have not saved any yet
export async function fetchMyGoals(userId: string): Promise<Goals | null> {
  const { data, error } = await supabase
    .from('goals')
    .select('daily_steps, weekly_distance_km')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    dailySteps: data.daily_steps,
    weeklyDistanceKm: Number(data.weekly_distance_km),
  };
}

// Save my goals: upsert adds my row the first time and changes it after that (Lab 06)
export async function saveMyGoals(userId: string, goals: Goals) {
  const { error } = await supabase.from('goals').upsert({
    user_id: userId,
    daily_steps: goals.dailySteps,
    weekly_distance_km: goals.weeklyDistanceKm,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}