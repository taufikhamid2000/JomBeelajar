import type { en } from './i18n/en';

/** Errors are keys into the `errors` strings. */
export type ErrorKey = keyof typeof en.errors;
export type Errors<K extends string> = Partial<Record<K, ErrorKey>>;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const checkSignup = (f: { fullName: string; email: string; password: string }): Errors<'fullName' | 'email' | 'password'> => ({
  ...(f.fullName.trim().length < 2 && { fullName: 'name' }),
  ...(!EMAIL_RE.test(f.email.trim()) && { email: 'email' }),
  ...(!(f.password.length >= 8 && /[a-zA-Z]/.test(f.password) && /[0-9]/.test(f.password)) && { password: 'password' }),
});
