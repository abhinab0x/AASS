export type UserRole =
  | 'farmer'
  | 'expert'
  | 'supplier';

export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserRole;
  date_joined: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginPayload {
  phone: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  phone: string;
  email?: string;
  password: string;
  password2: string;
}

export interface RegisterResponse {
  id: number;
  username: string;
  email: string;
  phone: string;
  role: UserRole;
}

export interface RefreshResponse {
  access: string;
  refresh?: string;
}

export interface LogoutResponse {
  message: string;
}