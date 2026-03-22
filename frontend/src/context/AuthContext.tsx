import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import api from '../utils/api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (u: User) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('dv_token');
    const savedUser  = localStorage.getItem('dv_user');

    if (savedToken && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser) as User;
        // Validate the token is still valid by hitting the profile endpoint
        api.get('/auth/profile', {
          headers: { Authorization: `Bearer ${savedToken}` }
        }).then(() => {
          // Token is valid — restore session
          setToken(savedToken);
          setUser(parsedUser);
        }).catch(() => {
          // Token expired or invalid — clear and force re-login
          localStorage.removeItem('dv_token');
          localStorage.removeItem('dv_user');
        }).finally(() => {
          setIsLoading(false);
        });
      } catch {
        localStorage.removeItem('dv_token');
        localStorage.removeItem('dv_user');
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback((t: string, u: User) => {
    localStorage.setItem('dv_token', t);
    localStorage.setItem('dv_user', JSON.stringify(u));
    setToken(t);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('dv_token');
    localStorage.removeItem('dv_user');
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((u: User) => {
    localStorage.setItem('dv_user', JSON.stringify(u));
    setUser(u);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}