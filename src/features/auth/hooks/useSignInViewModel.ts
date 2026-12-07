import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { useProfile } from '@/context/profile';
import { hasSession, signIn, validateEmail, validatePassword } from '../api';

// VIEW-MODEL: the form state, validation and the sign-in action.
export function useSignInViewModel(onSuccess: () => void) {
  const { updateProfile } = useProfile();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  // When the app opens: if the user signed in before, skip this screen (Lab 06: the saved session)
  useEffect(() => {
    async function check() {
      try {
        const signedIn = await hasSession();
        if (signedIn) {
          onSuccess();
          return;
        }
      } catch (error) {
        console.warn('Could not read the saved session', error);
      }
      setChecking(false);
    }
    check();
  }, []);

  async function submit() {
    const emailMessage = validateEmail(email);
    const passwordMessage = validatePassword(password);
    setEmailError(emailMessage);
    setPasswordError(passwordMessage);

    // Focus the first field that has an error (Lab 02: useRef + focus)
    if (emailMessage) {
      emailRef.current?.focus();
      return;
    }
    if (passwordMessage) {
      passwordRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const user = await signIn(email, password);
      updateProfile({ name: user.name, email: user.email });
      onSuccess();
    } catch (error) {
      // Supabase's own message, e.g. "Invalid login credentials" (Lab 06)
      setPasswordError(error instanceof Error ? error.message : 'Could not sign in. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return {
    email, setEmail, password, setPassword, visible, setVisible,
    emailError, passwordError, loading, checking, emailRef, passwordRef, submit,
  };
}