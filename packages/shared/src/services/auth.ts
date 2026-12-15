import type { AxiosInstance } from 'axios';
import type {
  AuthenticatedUser,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  UpdateProfilePayload,
} from '../types/auth';

export function createAuthService(api: AxiosInstance) {
  return {
    async loginRequest(email: string, senha: string): Promise<LoginResponse> {
      const { data } = await api.post<LoginResponse>('/usuarios/login', { email, senha });
      return data;
    },

    async registerRequest(payload: RegisterPayload): Promise<RegisterResponse> {
      const { data } = await api.post<RegisterResponse>('/usuarios', payload);
      return data;
    },

    async updateProfileRequest(payload: UpdateProfilePayload): Promise<AuthenticatedUser> {
      const { data } = await api.put<AuthenticatedUser>('/usuarios/me', payload);
      return data;
    },
  };
}
