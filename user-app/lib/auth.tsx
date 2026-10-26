import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile } from './api';

type AuthContextType = {
  user: UserProfile | null;
  loading: boolean;
  login: (newUser: UserProfile, token?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserProfile | null>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async (): Promise<UserProfile | null> => {
    try {
      const raw = await AsyncStorage.getItem('current_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        setUser(parsed);
        return parsed;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (newUser: UserProfile, token?: string) => {
    setUser(newUser);
    await AsyncStorage.setItem('current_user', JSON.stringify(newUser));
    if (token) {
      await AsyncStorage.setItem('user_token', token);
    }
    try {
      const { registerUserPushToken } = await import('./notifications');
      if (newUser?.id) void registerUserPushToken(newUser.id);
    } catch {
      // non-fatal
    }
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.multiRemove(['current_user', 'user_token']);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
