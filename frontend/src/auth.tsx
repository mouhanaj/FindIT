import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { api, ApiError, errorMessage, SESSION_EXPIRED, type Credentials } from './api';
import { ErrorNotice, Loading } from './components/ui';
import { useToast } from './components/Toast';
import { readSession, writeSession } from './session';
import type { User } from './types';

type Auth = {
  user: User | null;
  // True until a saved session has been checked with the API
  loading: boolean;
  error: string | null;
  retry: () => void;
  login: (credentials: Credentials) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
};

const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => readSession() !== null);
  const [error, setError] = useState<string | null>(null);

  // Reloading the page also clears the previous user's data from memory
  const logout = useCallback(() => {
    writeSession(null);
    window.location.assign('/');
  }, []);

  // The profile and role always come from the API, never from the browser's storage
  const restore = useCallback(async () => {
    const session = readSession();
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      setUser(await api.user(session.userId));
    } catch (cause) {
      if (!(cause instanceof ApiError && cause.status === 401)) setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => void restore(), [restore]);

  useEffect(() => {
    const onExpired = () => {
      // Several requests can fail together: tell the user once
      if (!readSession()) return;
      writeSession(null);
      setUser(null);
      toast('Your session has ended. Please log in again.', 'error');
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, [toast]);

  const login = useCallback(async (credentials: Credentials) => {
    writeSession(null);
    const result = await api.login(credentials);
    writeSession({ token: result.access_token, userId: result.user.id });
    try {
      setUser(await api.user(result.user.id));
      setError(null);
    } catch (cause) {
      writeSession(null);
      throw cause;
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, retry: () => void restore(), login, logout, setUser }),
    [user, loading, error, restore, login, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

// Routes for signed-in users. The API checks every permission again.
export function RequireAuth({ admin = false }: { admin?: boolean }) {
  const { user, loading, error, retry } = useAuth();
  const location = useLocation();

  if (loading) return <Loading label="Checking your session" />;
  if (error) return <ErrorNotice message={error} onRetry={retry} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (admin && user.role !== 'ADMIN') {
    return <ErrorNotice message="This page is reserved for administrators." />;
  }
  return <Outlet />;
}
