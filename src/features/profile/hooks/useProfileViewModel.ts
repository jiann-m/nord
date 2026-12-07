import { useEffect, useState } from 'react';
import { useProfile } from '@/context/profile';
import type { Units } from '@/data/profile';
import { bmi, signOut, validateNumber } from '../api';

// VIEW-MODEL: the body-details form, its checks, the units choice, the save action and sign out.
export function useProfileViewModel() {
  const { profile, updateProfile } = useProfile();
  const [age, setAge] = useState(String(profile.ageYears));
  const [weight, setWeight] = useState(String(profile.weightKg));
  const [height, setHeight] = useState(String(profile.heightCm));
  const [errors, setErrors] = useState({ age: '', weight: '', height: '' });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  // When the profile arrives from Supabase, show its numbers in the form
  useEffect(() => {
    setAge(String(profile.ageYears));
    setWeight(String(profile.weightKg));
    setHeight(String(profile.heightCm));
  }, [profile.ageYears, profile.weightKg, profile.heightCm]);

  // Typing again hides "Saved ✓" (the form has unsaved changes)
  function changeAge(text: string) {
    setAge(text);
    setSaved(false);
  }
  function changeWeight(text: string) {
    setWeight(text);
    setSaved(false);
  }
  function changeHeight(text: string) {
    setHeight(text);
    setSaved(false);
  }

  async function save() {
    const next = {
      age: validateNumber(age, 'Age', 13, 100),
      weight: validateNumber(weight, 'Weight', 30, 250),
      height: validateNumber(height, 'Height', 100, 230),
    };
    setErrors(next);
    if (next.age || next.weight || next.height) return;

    setSaving(true);
    setSaveError('');
    const ok = await updateProfile({ ageYears: Number(age), weightKg: Number(weight), heightCm: Number(height) });
    setSaving(false);
    if (ok) setSaved(true);
    else setSaveError('Saved on this phone only. Check your internet and save again.');
  }

  async function changeUnits(units: Units) {
    const ok = await updateProfile({ units });
    setSaveError(ok ? '' : 'Saved on this phone only. Check your internet and try again.');
  }

  // Sign out, then let the screen go back to Sign in
  async function signOutNow(onDone: () => void) {
    setSigningOut(true);
    try {
      await signOut();
      onDone();
    } catch (error) {
      console.warn('Could not sign out', error);
      setSigningOut(false);
    }
  }

  // Shown under the form, from the saved values
  const bodyMassIndex = bmi(profile.weightKg, profile.heightCm).toFixed(1);

  return {
    profile, age, weight, height, errors, saved, saving, saveError, bodyMassIndex, signingOut,
    changeAge, changeWeight, changeHeight, save, changeUnits, signOutNow,
  };
}