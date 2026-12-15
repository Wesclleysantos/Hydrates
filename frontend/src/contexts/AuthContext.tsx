import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { deleteAccountRequest, loginRequest, updateProfileRequest } from '../services/auth'
import { clearSession, readSession, saveSession } from '../services/authStorage'
import type { AuthenticatedUser, StoredSession } from '../types/auth'

type AuthContextValue = {
  user: AuthenticatedUser | null
  accessToken: string | null
  isAuthenticated: boolean
  login: (email: string, senha: string) => Promise<void>
  updateProfile: (nome: string, email: string) => Promise<void>
  deleteAccount: (senha: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => readSession())

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  const login = useCallback(async (email: string, senha: string) => {
    const response = await loginRequest(email, senha)
    const nextSession = { accessToken: response.access_token, user: response.usuario }
    saveSession(nextSession)
    setSession(nextSession)
  }, [])

  const updateProfile = useCallback(async (nome: string, email: string) => {
    if (!session) throw new Error('É necessário entrar na conta para atualizar o perfil.')
    const user = await updateProfileRequest({ nome, email })
    const nextSession = { ...session, user }
    saveSession(nextSession)
    setSession(nextSession)
  }, [session])

  const deleteAccount = useCallback(async (senha: string) => {
    await deleteAccountRequest({ senha })
    logout()
  }, [logout])

  useEffect(() => {
    const handleUnauthorized = () => logout()
    window.addEventListener('hydrates:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('hydrates:unauthorized', handleUnauthorized)
  }, [logout])

  useEffect(() => {
    if (!session) return
    try {
      const payload = session.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const decoded = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '='))) as { exp: number }
      const remaining = decoded.exp * 1000 - Date.now()
      if (remaining <= 0) logout()
      else {
        const timer = window.setTimeout(logout, remaining)
        return () => window.clearTimeout(timer)
      }
    } catch {
      logout()
    }
  }, [session, logout])

  const value = useMemo(() => ({
    user: session?.user ?? null,
    accessToken: session?.accessToken ?? null,
    isAuthenticated: session !== null,
    login,
    updateProfile,
    deleteAccount,
    logout,
  }), [session, login, updateProfile, deleteAccount, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser utilizado dentro de AuthProvider.')
  return context
}
