import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../utils/api';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'rounder_supervisor' | 'employee';
  designation?: string;
  profilePhoto?: string;
  assignedClient?: any;
  totalPaid?: number;
  paymentHistory?: any[];
  canShareLocation?: boolean;
  isSharingLocation?: boolean;
  isOnDuty?: boolean;
  idNumber?: string;
  operatingBalance?: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (u: Partial<User>) => void;
  isAdmin: boolean;
  isManager: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('lvsf_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('lvsf_token'));

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: t, user: u } = res.data;
    localStorage.setItem('lvsf_token', t);
    localStorage.setItem('lvsf_user', JSON.stringify(u));
    setToken(t);
    setUser(u);
  };

  const logout = () => {
    // Note: App keeps user logged in by design. This is only called on explicit logout.
    localStorage.removeItem('lvsf_token');
    localStorage.removeItem('lvsf_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updates: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    setUser(updated);
    localStorage.setItem('lvsf_user', JSON.stringify(updated));
  };

  useEffect(() => {
    if (token) {
      api.get('/auth/me').then(res => {
        setUser(res.data);
        localStorage.setItem('lvsf_user', JSON.stringify(res.data));
      }).catch(() => {});
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{
      user, token, login, logout, updateUser,
      isAdmin: user?.role === 'admin',
      isManager: ['admin', 'manager', 'rounder_supervisor'].includes(user?.role || ''),
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
