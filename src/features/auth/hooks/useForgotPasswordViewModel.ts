import { useState } from 'react';
import {
  passwordRules, resetPassword, sendResetCode, validateCode, validateEmail, validateMatch, validateNewPassword,
} from '../api';

// VIEW-MODEL: forgot password in two steps.
// Step 'email': send a code to the email. Step 'code': type the code and a new password.
export function useForgotPasswordViewModel(onDone: () => void) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({ email: '', code: '', password: '', confirm: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Step 1: check the email, then ask Supabase to send the code
  async function sendCode() {
    const emailMessage = validateEmail(email);
    setErrors({ email: emailMessage, code: '', password: '', confirm: '' });
    if (emailMessage) return;

    setLoading(true);
    try {
      await sendResetCode(email);
      setMessage(`We sent a 6-digit code to ${email.trim().toLowerCase()}`);
      setStep('code');
    } catch (error) {
      // Supabase's own message, e.g. "Email rate limit exceeded"
      setErrors({ email: error instanceof Error ? error.message : 'Could not send the code. Try again.', code: '', password: '', confirm: '' });
    } finally {
      setLoading(false);
    }
  }

  // Step 2: check the code and the new password, then save it
  async function save() {
    const next = {
      email: '',
      code: validateCode(code),
      password: validateNewPassword(password), // the same strong rules as Sign up
      confirm: validateMatch(password, confirm),
    };
    setErrors(next);
    if (next.code || next.password || next.confirm) return;

    setLoading(true);
    try {
      await resetPassword(email, code, password);
      // The code signed the user in, so go straight into the app
      onDone();
    } catch (error) {
      // e.g. "Token has expired or is invalid"
      setErrors({ ...next, code: error instanceof Error ? error.message : 'Could not change the password. Try again.' });
    } finally {
      setLoading(false);
    }
  }

  // Wrong email? Go back to step 1
  function changeEmail() {
    setStep('email');
    setCode('');
    setMessage('');
  }

  // The checklist under the new password, updated on every letter
  const rules = passwordRules(password);

  return {
    step, email, setEmail, code, setCode, password, setPassword, confirm, setConfirm, rules,
    errors, message, loading, sendCode, save, changeEmail,
  };
}