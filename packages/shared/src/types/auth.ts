export type AuthenticatedUser = {
  id: number;
  nome: string;
  email: string;
  pontos: number;
};

export type LoginResponse = {
  access_token: string;
  token_type: 'bearer';
  usuario: AuthenticatedUser;
};

export type RegisterPayload = {
  nome: string;
  email: string;
  senha: string;
};

export type UpdateProfilePayload = {
  nome: string;
  email: string;
};

export type DeleteAccountPayload = {
  senha: string;
};

export type RegisterResponse = {
  id: number;
  nome: string;
  email: string;
  peso: number | null;
  idade: number | null;
  pontos: number;
};

export type StoredSession = {
  accessToken: string;
  user: AuthenticatedUser;
};
