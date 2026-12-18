import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TOKEN_KEY, UNAUTHORIZED_EVENT, errorStatus } from '@/lib/api';
import { getGoogleIdToken } from '@/lib/firebase';
import { authService, type GoogleMode, type PublicRole, type RegisterPayload } from '@/services/auth';
import type { AdminPermission, User } from '@/types';

type AuthContextValue = {
  user: User | null;
  initializing: boolean;
  login: (email: string, password: string, role: PublicRole) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  loginWithGoogle: (role: PublicRole, mode: GoogleMode) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(() => !!localStorage.getItem(TOKEN_KEY));
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;
    /**
     * Restores the saved session. Only a real rejection (401/403) ends it — a network error or timeout
     * (e.g. the API still waking up) keeps the token and retries, so nobody is signed out by a slow server.
     */
    const restore = async (attempt = 0): Promise<void> => {
      try {
        const me = await authService.me();
        if (!cancelled) setUserState(me);
      } catch (error) {
        const status = errorStatus(error);
        if (status === 401 || status === 403) localStorage.removeItem(TOKEN_KEY);
        else if (attempt < 2 && !cancelled) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
          return restore(attempt + 1);
        }
      }
    };
    if (localStorage.getItem(TOKEN_KEY)) void restore().finally(() => { if (!cancelled) setInitializing(false); });

    const onUnauthorized = () => setUserState(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => { cancelled = true; window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized); };
  }, []);

  const startSession = useCallback(({ token, user }: { token: string; user: User }) => {
    localStorage.setItem(TOKEN_KEY, token);
    queryClient.clear();
    setUserState(user);
    return user;
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    initializing,
    login: (email, password, role) => authService.login(email, password, role).then(startSession),
    register: (payload) => authService.register(payload).then(startSession),
    loginWithGoogle: (role, mode) => getGoogleIdToken().then((token) => authService.google(token, role, mode)).then(startSession),
    logout: () => { localStorage.removeItem(TOKEN_KEY); queryClient.clear(); setUserState(null); },
    setUser: setUserState,
  }), [user, initializing, startSession, queryClient]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** What an admin-panel page requires: nothing, a section permission, or the super admin. */
export type Access = AdminPermission | 'superAdmin' | undefined;

/** Mirrors the backend's checks so the UI only offers what the signed-in admin can actually do. */
export const canAccess = (user: User | null | undefined, access: Access) =>
  !access || (user?.role === 'admin' && (user.isSuperAdmin || (access !== 'superAdmin' && Boolean(user.permissions?.includes(access)))));

export const homeFor = (role?: string) => (role === 'farmer' ? '/farmer' : role === 'admin' ? '/admin' : '/');
