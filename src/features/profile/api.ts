// MODEL for the profile: the rules for the body details, and signing out.
// The profile itself is loaded and saved by context/profile.tsx (the profiles table).
import { supabase } from '@/lib/supabase';

// Checks one number field, e.g. validateNumber('70', 'Weight', 30, 250)
export function validateNumber(text: string, label: string, min: number, max: number) {
  const value = Number(text);
  if (!text.trim() || Number.isNaN(value)) return `Enter your ${label.toLowerCase()}`;
  if (value < min || value > max) return `${label} must be between ${min} and ${max}`;
  return '';
}

// Body mass index = weight (kg) / height (m)²
export function bmi(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

// Sign out: Supabase deletes the saved session from the phone (Lab 06)
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}