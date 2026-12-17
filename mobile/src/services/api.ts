import axios from 'axios';
import { Platform } from 'react-native';
import { clearSession, getAccessToken } from './authStorage';

const defaultApiUrl = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';

export const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL?.trim() || defaultApiUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

const unauthorizedListeners = new Set<() => void>();

export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      void clearSession()
        .catch(() => undefined)
        .finally(() => unauthorizedListeners.forEach((listener) => listener()));
    }
    return Promise.reject(error);
  },
);
