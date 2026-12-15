import { authService } from '@/services/auth.service';
import { tokenService } from '@/services/token.service';

import type { AuthTokens } from '@/types/auth';

let refreshPromise: Promise<AuthTokens> | null = null;

export const sessionService = {
  refreshTokens(tokens: AuthTokens): Promise<AuthTokens> {
    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      const response = await authService.refresh(
        tokens.refresh
      );

      const updatedTokens: AuthTokens = {
        access: response.access,
        refresh: response.refresh ?? tokens.refresh,
      };

      await tokenService.saveTokens(updatedTokens);

      return updatedTokens;
    })().finally(() => {
      refreshPromise = null;
    });

    return refreshPromise;
  },

  async waitForRefresh(): Promise<void> {
    if (refreshPromise) {
      try {
        await refreshPromise;
      } catch {
        // The caller handles session cleanup.
      }
    }
  },
};