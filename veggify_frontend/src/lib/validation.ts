import { z } from 'zod';

export const phoneSchema = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');

/** Mirrors the backend password policy. */
export const PASSWORD_RULES = [
  { label: '8+ characters', test: (v: string) => v.length >= 8 },
  { label: 'Uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Number', test: (v: string) => /\d/.test(v) },
  { label: 'Symbol (@ # $ !)', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

export const passwordSchema = z.string().max(128).refine(
  (v) => PASSWORD_RULES.every((r) => r.test(v)),
  'Use 8+ characters with upper & lower case letters, a number and a symbol',
);

/** password + confirm pair used by sign-up, reset and change-password forms */
export const withConfirm = <T extends z.ZodRawShape>(shape: T, field = 'password') =>
  z.object({ ...shape, confirm: z.string() }).refine((v) => { const r = v as Record<string, unknown>; return r[field] === r.confirm; }, { path: ['confirm'], message: "Passwords don't match" });
