// MODEL for auth: the form checks and the calls to Supabase Auth (Lab 06, Part E).
import { supabase } from '@/lib/supabase';

export function validateEmail(email: string) {
  if (!email.trim()) return 'Enter your email';
  if (!email.includes('@') || !email.includes('.')) return 'Enter a valid email';
  return '';
}

export function validatePassword(password: string) {
  if (!password) return 'Enter your password';
  if (password.length < 8) return 'Password needs at least 8 characters';
  return '';
}

// Is someone already signed in? supabase-js keeps the session on the phone (auth.storage)
export async function hasSession() {
  const { data } = await supabase.auth.getSession();
  return data.session !== null;
}

// Sign in. The profile is then loaded by context/profile.tsx.
export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw new Error(error.message);
}

// Create the account, then add the user's row to the profiles table.
// "Confirm email" is off in our Supabase project, so signUp signs the user in at once.
export async function signUp(name: string, email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error('Turn off "Confirm email" in Supabase first');

  // The id is filled in by the table (default auth.uid()); the body details use the table's defaults
  const { error: profileError } = await supabase.from('profiles').insert({ name: name.trim() });
  if (profileError) throw new Error(profileError.message);

  return { name: name.trim(), email: data.user?.email ?? '' };
}