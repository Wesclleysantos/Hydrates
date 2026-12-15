import { api } from './api'
import type { LoginResponse, RegisterPayload, RegisterResponse } from '../types/auth'

export async function loginRequest(email: string, senha: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/usuarios/login', { email, senha })
  return data
}

export async function registerRequest(payload: RegisterPayload): Promise<RegisterResponse> {
  const { data } = await api.post<RegisterResponse>('/usuarios', payload)
  return data
}
