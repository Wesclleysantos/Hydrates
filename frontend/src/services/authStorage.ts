import type { AuthenticatedUser, StoredSession } from '../types/auth'

const STORAGE_KEY = 'hydrates.session'

function tokenIsExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1]
    if (!payload) return true
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))) as { exp?: number }
    return typeof decoded.exp !== 'number' || decoded.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<StoredSession>
    const user = value.user as Partial<AuthenticatedUser> | undefined
    if (
      typeof value.accessToken !== 'string' ||
      !user || typeof user.id !== 'number' || typeof user.nome !== 'string' ||
      typeof user.email !== 'string' || typeof user.pontos !== 'number' ||
      tokenIsExpired(value.accessToken)
    ) {
      clearSession()
      return null
    }
    return value as StoredSession
  } catch {
    clearSession()
    return null
  }
}

export function saveSession(session: StoredSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function getAccessToken(): string | null {
  return readSession()?.accessToken ?? null
}
