import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

interface AuthContextType {
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (firstName: string, lastName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function readJson<T>(response: Response): Promise<T> {
  return response.json() as Promise<T>;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError(null);

    fetch('/api/auth/me', { credentials: 'same-origin', signal: controller.signal })
      .then(async response => {
        if (response.status === 401) {
          setUser(null);
          setStatus('unauthenticated');
          return;
        }
        if (!response.ok) {
          const result = await readJson<{ error?: string }>(response);
          throw new Error(result.error || 'Unable to check your sign-in status.');
        }
        const result = await readJson<{ user: AuthUser }>(response);
        setUser(result.user);
        setStatus('authenticated');
      })
      .catch(cause => {
        if (controller.signal.aborted) return;
        setUser(null);
        setError(cause instanceof Error ? cause.message : 'Unable to connect to the authentication service.');
        setStatus('error');
      });

    return () => controller.abort();
  }, [attempt]);

  const submitCredentials = useCallback(async (endpoint: string, body: Record<string, string>) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const result = await readJson<{ user?: AuthUser; error?: string }>(response);
    if (!response.ok || !result.user) {
      throw new Error(result.error || 'Unable to sign in. Please try again.');
    }

    setUser(result.user);
    setError(null);
    setStatus('authenticated');
  }, []);

  const login = useCallback((email: string, password: string) => {
    return submitCredentials('/api/auth/login', { email, password });
  }, [submitCredentials]);

  const signup = useCallback((
    firstName: string,
    lastName: string,
    email: string,
    password: string,
  ) => {
    return submitCredentials('/api/auth/signup', { firstName, lastName, email, password });
  }, [submitCredentials]);

  const logout = useCallback(async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
    });
    if (!response.ok) {
      const result = await readJson<{ error?: string }>(response);
      throw new Error(result.error || 'Unable to sign out. Please try again.');
    }
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const retry = useCallback(() => setAttempt(value => value + 1), []);

  const value = useMemo(() => ({
    user,
    status,
    error,
    login,
    signup,
    logout,
    retry,
  }), [user, status, error, login, signup, logout, retry]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
