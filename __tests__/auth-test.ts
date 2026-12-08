import {
  passwordRules, validateCode, validateEmail, validateMatch, validateNewPassword, validatePassword,
} from '../src/features/auth/api';

// A fake for Supabase: tests do not talk to the internet (Lab 07: jest.mock)
jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

describe('validateEmail', () => {
  test('accepts a normal email', () => {
    expect(validateEmail('nour@example.com')).toBe('');
  });

  test('rejects an email without @', () => {
    expect(validateEmail('nour.example.com')).toBe('Enter a valid email');
  });
});

describe('validatePassword (sign in)', () => {
  test('only checks that a password was typed and is long enough', () => {
    expect(validatePassword('')).toBe('Enter your password');
    expect(validatePassword('oldpassword')).toBe('');
  });
});

describe('validateNewPassword (sign up)', () => {
  test('accepts a strong password', () => {
    expect(validateNewPassword('Nord2026!')).toBe('');
  });

  test('rejects a short password', () => {
    expect(validateNewPassword('Ab1!')).toBe('Password needs at least 8 characters');
  });

  test('asks for a capital letter, a small letter, a number and a symbol', () => {
    expect(validateNewPassword('nord2026!')).toBe('Password needs a capital letter (A-Z)');
    expect(validateNewPassword('NORD2026!')).toBe('Password needs a small letter (a-z)');
    expect(validateNewPassword('Nordnord!')).toBe('Password needs a number (0-9)');
    expect(validateNewPassword('Nord2026')).toBe('Password needs a symbol (e.g. ! @ # $)');
  });
});

describe('passwordRules', () => {
  test('ticks only the rules the password meets', () => {
    const met = passwordRules('abc').map((rule) => rule.met);
    expect(met).toEqual([false, false, true, false, false]);
  });
});

describe('forgot password: validateCode', () => {
  test('accepts 6 digits', () => {
    expect(validateCode('123456')).toBe('');
  });

  test('rejects an empty code', () => {
    expect(validateCode('  ')).toBe('Enter the code from the email');
  });

  test('rejects a code that is too short or has letters', () => {
    expect(validateCode('1234')).toBe('The code has 6 digits');
    expect(validateCode('12ab56')).toBe('The code has 6 digits');
  });
});

describe('forgot password: validateMatch', () => {
  test('accepts the same password twice', () => {
    expect(validateMatch('Nord2026!', 'Nord2026!')).toBe('');
  });

  test('rejects two different passwords', () => {
    expect(validateMatch('Nord2026!', 'Nord2026?')).toBe('The passwords do not match');
  });
});