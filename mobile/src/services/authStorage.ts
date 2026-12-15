import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { AuthenticatedUser, StoredSession } from '@hydrates/shared';

const STORAGE_KEY = 'hydrates.mobile.session';

async function readRaw(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
  }
  return SecureStore.getItemAsync(STORAGE_KEY);
}

export async function readSession(): Promise<StoredSession | null> {
  try {
    const raw = await readRaw();
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StoredSession>;
    const user = value.user as Partial<AuthenticatedUser> | undefined;
    if (
      typeof value.accessToken !== 'string' ||
      !user || typeof user.id !== 'number' || typeof user.nome !== 'string' ||
      typeof user.email !== 'string' || typeof user.pontos !== 'number'
    ) {
      await clearSession();
      return null;
    }
    return value as StoredSession;
  } catch {
    try { await clearSession(); } catch { /* A sessão permanece inválida mesmo se a limpeza local falhar. */ }
    return null;
  }
}

export async function saveSession(session: StoredSession): Promise<void> {
  const value = JSON.stringify(session);
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEY, value);
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}

export async function getAccessToken(): Promise<string | null> {
  return (await readSession())?.accessToken ?? null;
}
