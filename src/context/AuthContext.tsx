'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { AuthSession } from '@/lib/authEdge';

interface AuthContextType {
  user: AuthSession | null;
  loading: boolean;
  login: (username: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  hasRole: () => false,
});

export function AuthProvider({
  children,
  initialUser = null,
  isInternalPdfRender = false,
}: {
  children: React.ReactNode;
  initialUser?: AuthSession | null;
  isInternalPdfRender?: boolean;
}) {
  const [user, setUser] = useState<AuthSession | null>(initialUser);
  const [loading, setLoading] = useState(!initialUser && !isInternalPdfRender);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const hasPdfTokenInUrl =
      typeof window !== 'undefined' &&
      Boolean(pathname?.startsWith('/reports/')) &&
      new URLSearchParams(window.location.search).has('__pdf_token');

    if (isInternalPdfRender || hasPdfTokenInUrl) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (cancelled) return;
          if (data.user) {
            setUser(data.user);
          } else {
            setUser(null);
            if (pathname && pathname !== '/login') {
              router.replace(`/login?next=${encodeURIComponent(pathname)}`);
            }
          }
        } else if (!cancelled) {
          setUser(null);
        }
      } catch (e) {
        console.error('Failed to load session:', e);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadUser();
    return () => {
      cancelled = true;
    };
  }, [isInternalPdfRender, pathname, router]);

  const login = async (username: string, password = '') => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        router.refresh();
        return { success: true };
      }
      return { success: false, error: data.error || 'Authentication failed' };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      router.replace('/login');
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const hasRole = (roles: string[]) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
