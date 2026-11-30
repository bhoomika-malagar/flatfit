import { create } from 'zustand';

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  intent: 'NEED_ROOM' | 'HAVE_ROOM';
  isVerified: boolean;
  /** Confirmed with the emailed code (or by signing in with Google) */
  emailVerified: boolean;
  /** False for Google-only accounts that haven't set a password */
  hasPassword: boolean;
  /** The shared demo login: kept apart from real people, settings locked */
  isDemo?: boolean;
};

type AuthState = {
  /** 'checking' while we try to restore a session on page load */
  status: 'checking' | 'authenticated' | 'guest';
  user: User | null;
  /**
   * Kept in memory only, never localStorage: anything in localStorage can be read by
   * injected scripts (XSS). On reload we get a new one from the httpOnly refresh cookie.
   */
  accessToken: string | null;
  setSession: (user: User, accessToken: string) => void;
  clearSession: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: 'checking',
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => set({ status: 'authenticated', user, accessToken }),
  clearSession: () => set({ status: 'guest', user: null, accessToken: null }),
}));
