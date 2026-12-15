import { create, isAxiosError } from 'axios';

import type {
  InternalAxiosRequestConfig,
} from 'axios';

import { ENV } from '@/config/env';
import { useAuthStore } from '@/stores/auth.store';

interface AuthRequestConfig
  extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _accessToken?: string;
}

export const protectedClient = create({
  baseURL: ENV.API_URL,
  timeout: ENV.API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

protectedClient.interceptors.request.use(
  (config: AuthRequestConfig) => {
    const { tokens, status, isLoading } =
      useAuthStore.getState();

    if (
      !tokens ||
      status !== 'authenticated' ||
      isLoading
    ) {
      throw new Error('Authentication required.');
    }

    config.headers.set(
      'Authorization',
      `Bearer ${tokens.access}`
    );

    config._accessToken = tokens.access;

    return config;
  }
);

protectedClient.interceptors.response.use(
  (response) => response,

  async (error: unknown) => {
    if (!isAxiosError(error)) {
      throw error;
    }

    const originalRequest =
      error.config as AuthRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      !originalRequest._accessToken
    ) {
      throw error;
    }

    originalRequest._retry = true;

    const tokens =
      await useAuthStore.getState().refreshSession(
        originalRequest._accessToken
      );

    originalRequest.headers.set(
      'Authorization',
      `Bearer ${tokens.access}`
    );

    return protectedClient.request(originalRequest);
  }
);