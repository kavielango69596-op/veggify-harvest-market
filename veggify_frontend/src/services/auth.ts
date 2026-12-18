import { get, post, put } from '@/lib/api';
import type { User } from '@/types';

type AuthResponse = { token: string; user: User };
export type PublicRole = 'customer' | 'farmer';
export type RegisterPayload = { name: string; email: string; phone: string; password: string; role: PublicRole };
export type GoogleMode = 'login' | 'register';

export const authService = {
  login: (email: string, password: string, role: PublicRole) => post<AuthResponse>('/auth/login', { email, password, role }),
  register: (payload: RegisterPayload) => post<AuthResponse>('/auth/register', payload),
  google: (idToken: string, role: PublicRole, mode: GoogleMode) => post<AuthResponse>('/auth/google', { idToken, role, mode }),
  me: () => get<User>('/auth/me'),
  forgotPassword: (email: string) => post<{ message: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => post<{ message: string }>(`/auth/reset-password/${token}`, { password }),
  verifyPassword: (currentPassword: string) => post<void>('/auth/password/verify', { currentPassword }),
  /** Omit currentPassword when a Google-only account sets its first password. */
  changePassword: (newPassword: string, currentPassword?: string) =>
    put<{ message: string; token: string; user: User }>('/auth/password', { currentPassword, newPassword }),
};
