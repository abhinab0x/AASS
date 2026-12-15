import { apiClient } from '@/services/api/client';

import type {
  AuthTokens,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  RefreshResponse,
  LogoutResponse,
  User,
} from '@/types/auth';

export const authService = {
  async login(payload: LoginPayload): Promise<AuthTokens> {
    const response = await apiClient.post<AuthTokens>(
      '/accounts/login/',
      payload
    );

    return response.data;
  },

  async register(
    payload: RegisterPayload
  ): Promise<RegisterResponse> {
    const response =
      await apiClient.post<RegisterResponse>(
        '/accounts/register/',
        payload
      );

    return response.data;
  },

  async getProfile(access: string): Promise<User> {
    const response = await apiClient.get<User>(
      '/accounts/me/',
      {
        headers: {
          Authorization: `Bearer ${access}`,
        },
      }
    );

    return response.data;
  },

  async refresh(refresh: string): Promise<RefreshResponse> {
    const response =
      await apiClient.post<RefreshResponse>(
        '/token/refresh/',
        { refresh }
      );

    return response.data;
  },

  async logout(
    access: string,
    refresh: string
  ): Promise<LogoutResponse> {
    const response =
      await apiClient.post<LogoutResponse>(
        '/accounts/logout/',
        { refresh },
        {
          headers: {
            Authorization: `Bearer ${access}`,
          },
        }
      );

    return response.data;
  },
};