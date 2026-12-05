'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type { CurrentUserResult } from '@/services/auth.service';
import {
  login as loginApi,
  logout as logoutApi,
  me as meApi,
  refresh as refreshApi,
  parseCurrentUser,
} from '@/services/auth.service';

interface SessionContextType {
  user: CurrentUserResult | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  me: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUserResult | null>(null);
  const [loading, setLoading] = useState(true);
  const isRefreshing = useRef(false);

  const me = useCallback(async () => {
    try {
      const response = await meApi();
      setUser(response);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      await me();
      if (!cancelled) setLoading(false);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [me]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginApi(email, password);
      setUser(parseCurrentUser(response.data));
      setLoading(false);
    },
    [],
  );

  const refresh = useCallback(async () => {
    if (isRefreshing.current) return;
    isRefreshing.current = true;
    try {
      await refreshApi();
      await me();
    } catch {
      setUser(null);
    } finally {
      isRefreshing.current = false;
    }
  }, [me]);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // ignore errors, always clear local state
    }
    setUser(null);
    setLoading(false);
  }, []);

  const value: SessionContextType = {
    user,
    isAuthenticated: !!user,
    loading,
    login,
    logout,
    refresh,
    me,
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
