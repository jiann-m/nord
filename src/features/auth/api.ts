// MODEL for auth: the form checks and the calls to Supabase Auth (Lab 06, Part E).
import { supabase } from '@/lib/supabase';

export function validateEmail(email: string) {
  if (!email.trim()) return 'Enter your email';
  if (!email.includes('@') || !email.includes('.')) return 'Enter a valid email';
  return '';
}

// The rules for a NEW password (sign up). Each rule says if this password meets it,
// so the screen can tick them off while the user types.
export function passwordRules(password: string) {
  return [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'A capital letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'A small letter (a-z)', met: /[a-z]/.test(password) },
    { label: 'A number (0-9)', met: /[0-9]/.test(password) },
    { label: 'A symbol (e.g. ! @ # $)', met: /[^A-Za-z0-9]/.test(password) },
  ];
}

// A new password must meet every rule. Signing in only needs validatePassword,
// so accounts made before these rules can still sign in.
export function validateNewPassword(password: string) {
  if (!password) return 'Enter a password';
  const missing = passwordRules(password).find((rule) => !rule.met);
  // e.g. "Password needs a capital letter (A-Z)"
  if (missing) return `Password needs ${missing.label.charAt(0).toLowerCase()}${missing.label.slice(1)}`;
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



// ---- Forgot password (Supabase Auth: a 6-digit code by email) ----

// The code in the email has 6 digits
export function validateCode(code: string) {
  const text = code.trim();
  if (!text) return 'Enter the code from the email';
  if (text.length !== 6 || Number.isNaN(Number(text))) return 'The code has 6 digits';
  return '';
}

// The new password typed twice must be the same
export function validateMatch(password: string, confirm: string) {
  if (!confirm) return 'Type the new password again';
  if (password !== confirm) return 'The passwords do not match';
  return '';
}

// Step 1: Supabase emails a reset code to this address
export async function sendResetCode(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw new Error(error.message);
}

// Step 2: check the code (this signs the user in), then save the new password
export async function resetPassword(email: string, code: string, newPassword: string) {
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.trim(),
    type: 'recovery',
  });
  if (error) throw new Error(error.message);

  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) throw new Error(updateError.message);
}