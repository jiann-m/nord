// The signed-in user's profile in Supabase (the profiles table). Used by context/profile.tsx.
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/data/profile';

// My profile, or null if the row is not there yet (just after sign up it is added a moment later)
export async function fetchMyProfile(userId: string): Promise<Profile | null> {
  const { data: session } = await supabase.auth.getSession();
  const email = session.session ? session.session.user.email ?? '' : '';

  const { data, error } = await supabase
    .from('profiles')
    .select('name, age_years, weight_kg, height_cm, units')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    name: data.name,
    email,
    ageYears: data.age_years,
    weightKg: Number(data.weight_kg),
    heightCm: Number(data.height_cm),
    units: data.units,
  };
}

// Save the parts of the profile that are in the table (the email lives in Supabase Auth)
export async function saveMyProfile(userId: string, profile: Profile) {
  const { error } = await supabase
    .from('profiles')
    .update({
      name: profile.name,
      age_years: profile.ageYears,
      weight_kg: profile.weightKg,
      height_cm: profile.heightCm,
      units: profile.units,
    })
    .eq('id', userId);
  if (error) throw new Error(error.message);
}