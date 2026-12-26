import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, getReadableErrorMessage, googleProvider, isAdminEmail } from '../lib/firebase';

export interface AdminSession {
  token: string;
  username: string;
}

interface AuthContextValue {
  // Customer (Google Account ONLY)
  user: User | null;
  authReady: boolean;
  isAdmin: boolean; // True when Firebase user is the verified store owner for Firestore rules
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  logOut: () => Promise<void>;

  // Admin Console (Username + Password ONLY, Bearer token held in memory)
  adminSession: AdminSession | null;
  adminAuthReady: boolean;
  adminConfigured: boolean;
  adminAuthSource: 'env' | 'setup' | null;
  adminAuthError: string | null;
  clearAdminAuthError: () => void;
  adminSignIn: (username: string, password: string) => Promise<boolean>;
  adminSetup: (username: string, password: string) => Promise<boolean>;
  adminLogOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [adminAuthReady, setAdminAuthReady] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminAuthSource, setAdminAuthSource] = useState<'env' | 'setup' | null>(null);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Check whether server-side admin credentials are configured (env or claimed setup)
  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAdminConfigured(Boolean(data?.configured));
        setAdminAuthSource(data?.source === 'env' || data?.source === 'setup' ? data.source : null);
      })
      .catch(() => {
        if (!active) return;
        setAdminConfigured(false);
      })
      .finally(() => {
        if (active) setAdminAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (error) {
      setAuthError(getReadableErrorMessage(error));
      return null;
    }
  }, []);

  const logOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(getReadableErrorMessage(error));
    }
  }, []);

  const adminSignIn = useCallback(async (username: string, password: string): Promise<boolean> => {
    setAdminAuthError(null);
    try {
      const resp = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.token) {
        if (resp.status === 409) {
          setAdminConfigured(false);
        }
        setAdminAuthError(data?.error || 'Invalid admin username or password.');
        return false;
      }
      setAdminConfigured(true);
      setAdminAuthSource(data.source === 'env' ? 'env' : 'setup');
      setAdminSession({ token: String(data.token), username: String(data.username) });
      return true;
    } catch {
      setAdminAuthError('Unable to reach authentication server. Please try again.');
      return false;
    }
  }, []);

  const adminSetup = useCallback(async (username: string, password: string): Promise<boolean> => {
    setAdminAuthError(null);
    try {
      const resp = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.token) {
        if (resp.status === 409) {
          setAdminConfigured(true);
        }
        setAdminAuthError(data?.error || 'Unable to save admin credentials.');
        return false;
      }
      setAdminConfigured(true);
      setAdminAuthSource('setup');
      setAdminSession({ token: String(data.token), username: String(data.username) });
      return true;
    } catch {
      setAdminAuthError('Unable to reach authentication server. Please try again.');
      return false;
    }
  }, []);

  const adminLogOut = useCallback(async () => {
    setAdminAuthError(null);
    const token = adminSession?.token;
    setAdminSession(null);
    if (!token) return;
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Token cleared in memory regardless of network hiccup
    }
  }, [adminSession]);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearAdminAuthError = useCallback(() => setAdminAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isAdmin: isAdminEmail(user?.email, user?.emailVerified),
      authError,
      clearAuthError,
      signInWithGoogle,
      logOut,
      adminSession,
      adminAuthReady,
      adminConfigured,
      adminAuthSource,
      adminAuthError,
      clearAdminAuthError,
      adminSignIn,
      adminSetup,
      adminLogOut,
    }),
    [
      user,
      authReady,
      authError,
      clearAuthError,
      signInWithGoogle,
      logOut,
      adminSession,
      adminAuthReady,
      adminConfigured,
      adminAuthSource,
      adminAuthError,
      clearAdminAuthError,
      adminSignIn,
      adminSetup,
      adminLogOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
