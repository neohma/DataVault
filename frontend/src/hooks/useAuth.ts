// src/hooks/useAuth.ts
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export function useAuth() {
  const { user, token, setUser, setToken, logout } = useAppStore();
  const router = useRouter();

  // On mount: restore token from localStorage and validate it
  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('dv_token') : null;
    if (!saved) return;
    setToken(saved);
    authApi.me()
      .then(setUser)
      .catch(() => {
        logout();
        router.replace('/auth');
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(email: string, password: string) {
    const data = await authApi.login(email, password);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function signOut() {
    logout();
    router.replace('/auth');
  }

  return { user, token, signIn, signOut };
}
