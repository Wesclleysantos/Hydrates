import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthenticatedUser, StoredSession, UpdateProfilePayload } from '@hydrates/shared';
import { authService } from '../services/auth';
import { onUnauthorized } from '../services/api';
import { clearSession, readSession, saveSession } from '../services/authStorage';
import { cancelHydrationReminders } from '../services/reminders';

type AuthContextValue = {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, senha: string) => Promise<void>;
  register: (nome: string, email: string, senha: string) => Promise<void>;
  updateProfile: (profile: UpdateProfilePayload) => Promise<void>;
  deleteAccount: (senha: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    await Promise.allSettled([clearSession(), cancelHydrationReminders()]);
    setSession(null);
  }, []);

  const login = useCallback(async (email: string, senha: string) => {
    const response = await authService.loginRequest(email, senha);
    const nextSession = { accessToken: response.access_token, user: response.usuario };
    await saveSession(nextSession);
    setSession(nextSession);
  }, []);

  const register = useCallback(async (nome: string, email: string, senha: string) => {
    await authService.registerRequest({ nome, email, senha });
  }, []);

  const updateProfile = useCallback(async (profile: UpdateProfilePayload) => {
    if (!session) throw new Error('É necessário entrar na conta para atualizar o perfil.');
    const user = await authService.updateProfileRequest(profile);
    const nextSession = { ...session, user };
    await saveSession(nextSession);
    setSession(nextSession);
  }, [session]);

  const deleteAccount = useCallback(async (senha: string) => {
    await authService.deleteAccountRequest({ senha });
    await logout();
  }, [logout]);

  useEffect(() => {
    let active = true;
    readSession()
      .then((storedSession) => { if (active) setSession(storedSession); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => onUnauthorized(() => { void logout(); }), [logout]);

  const value = useMemo(() => ({
    user: session?.user ?? null,
    isAuthenticated: session !== null,
    isLoading,
    login,
    register,
    updateProfile,
    deleteAccount,
    logout,
  }), [session, isLoading, login, register, updateProfile, deleteAccount, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  return context;
}
