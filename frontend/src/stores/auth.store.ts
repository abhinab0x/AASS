import { create } from 'zustand';
import { isAxiosError } from 'axios';

import { authService } from '@/services/auth.service';
import { tokenService } from '@/services/token.service';
import { sessionService } from '@/services/session.service';
import { getApiError } from '@/utils/api-error';

import type {
  User,
  AuthTokens,
  LoginPayload,
} from '@/types/auth';

type AuthStatus =
  | 'initializing'
  | 'authenticated'
  | 'unauthenticated'
  | 'unavailable';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  status: AuthStatus;
  isLoading: boolean;
  error: string | null;

  login: (payload: LoginPayload) => Promise<boolean>;

  restoreSession: () => Promise<void>;

  refreshSession: (
    failedAccess: string
  ) => Promise<AuthTokens>;

  expireSession: () => Promise<void>;

  logout: () => Promise<boolean>;

  clearError: () => void;
}

export const useAuthStore = create<AuthState>(
  (set, get) => ({
    // ==========================================
    // INITIAL STATE
    // ==========================================

    user: null,
    tokens: null,
    status: 'initializing',
    isLoading: false,
    error: null,

    // ==========================================
    // CLEAR ERROR
    // ==========================================

    clearError: () => {
      set({ error: null });
    },

    // ==========================================
    // LOGIN
    // ==========================================

    login: async (payload) => {
      if (get().isLoading) return false;

      set({
        isLoading: true,
        error: null,
      });

      try {
        const tokens = await authService.login(payload);

        const user = await authService.getProfile(
          tokens.access
        );

        await tokenService.saveTokens(tokens);

        set({
          user,
          tokens,
          status: 'authenticated',
          isLoading: false,
          error: null,
        });

        return true;
      } catch (error) {
        set({
          isLoading: false,
          error: getApiError(error),
        });

        return false;
      }
    },

    // ==========================================
    // RESTORE SAVED SESSION
    // ==========================================

    restoreSession: async () => {
      if (get().isLoading) return;

      set({
        status: 'initializing',
        isLoading: true,
        error: null,
      });

      try {
        let tokens = await tokenService.getTokens();

        // No saved session
        if (!tokens) {
          set({
            user: null,
            tokens: null,
            status: 'unauthenticated',
            isLoading: false,
            error: null,
          });

          return;
        }

        let user: User;

        try {
          // Try the existing access token
          user = await authService.getProfile(
            tokens.access
          );
        } catch (error) {
          // Preserve session on network or server errors
          if (
            !isAxiosError(error) ||
            error.response?.status !== 401
          ) {
            throw error;
          }

          // Renew the expired access token
          tokens =
            await sessionService.refreshTokens(tokens);

          // Retrieve profile using the renewed token
          user = await authService.getProfile(
            tokens.access
          );
        }

        set({
          user,
          tokens,
          status: 'authenticated',
          isLoading: false,
          error: null,
        });
      } catch (error) {
        // Server rejected the authentication session
        if (
          isAxiosError(error) &&
          error.response?.status === 401
        ) {
          await get().expireSession();
          return;
        }

        // Preserve saved tokens on temporary failures
        set({
          user: null,
          tokens: null,
          status: 'unavailable',
          isLoading: false,
          error: getApiError(error),
        });
      }
    },

    // ==========================================
    // AUTOMATIC SESSION REFRESH
    // ==========================================

    refreshSession: async (failedAccess) => {
      const { tokens, status, isLoading } = get();

      if (
        !tokens ||
        status !== 'authenticated' ||
        isLoading
      ) {
        throw new Error('Session is unavailable.');
      }

      // Another request may have already renewed
      // the access token.
      if (tokens.access !== failedAccess) {
        return tokens;
      }

      try {
        const updatedTokens =
          await sessionService.refreshTokens(tokens);

        const currentState = get();

        // Do not restore an inactive session.
        if (
          currentState.status !== 'authenticated' ||
          currentState.isLoading
        ) {
          throw new Error(
            'Session is no longer active.'
          );
        }

        set({
          tokens: updatedTokens,
        });

        return updatedTokens;
      } catch (error) {
        // Expire the session only if the server
        // rejects the current refresh token.
        if (
          isAxiosError(error) &&
          error.response?.status === 401 &&
          !get().isLoading &&
          get().tokens?.refresh === tokens.refresh
        ) {
          await get().expireSession();
        }

        throw error;
      }
    },

    // ==========================================
    // EXPIRE INVALID SESSION
    // ==========================================

    expireSession: async () => {
      set({
        user: null,
        tokens: null,
        status: 'unavailable',
        isLoading: true,
      });

      try {
        await tokenService.clearTokens();

        set({
          user: null,
          tokens: null,
          status: 'unauthenticated',
          isLoading: false,
          error:
            'Your session has expired. Please log in again.',
        });
      } catch {
        set({
          user: null,
          tokens: null,
          status: 'unavailable',
          isLoading: false,
          error: 'Unable to clear the saved session.',
        });
      }
    },

    // ==========================================
    // LOGOUT
    // ==========================================

    logout: async () => {
      if (get().isLoading) return false;

      set({
        isLoading: true,
        error: null,
      });

      let warning: string | null = null;

      try {
        // Wait for any ongoing token refresh.
        await sessionService.waitForRefresh();

        // Retrieve the latest saved tokens.
        let tokens = await tokenService.getTokens();

        if (tokens) {
          try {
            // Attempt server-side session revocation.
            await authService.logout(
              tokens.access,
              tokens.refresh
            );
          } catch (error) {
            // Renew the access token if it has expired.
            if (
              isAxiosError(error) &&
              error.response?.status === 401
            ) {
              tokens =
                await sessionService.refreshTokens(tokens);

              // Retry logout with the renewed tokens.
              await authService.logout(
                tokens.access,
                tokens.refresh
              );
            } else {
              throw error;
            }
          }
        }
      } catch {
        warning =
          'Signed out locally. Server session revocation could not be confirmed.';
      }

      try {
        // Always attempt to remove local credentials.
        await tokenService.clearTokens();

        set({
          user: null,
          tokens: null,
          status: 'unauthenticated',
          isLoading: false,
          error: warning,
        });

        return true;
      } catch {
        set({
          user: null,
          tokens: null,
          status: 'unavailable',
          isLoading: false,
          error: 'Unable to clear the saved session.',
        });

        return false;
      }
    },
  })
);
