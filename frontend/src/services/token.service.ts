import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthTokens } from '@/types/auth';

const SESSION_KEY = 'agrosense.auth.session';

let webSession: AuthTokens | null = null;

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible:
    SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const tokenService = {
  async saveTokens(tokens: AuthTokens): Promise<void> {
    if (Platform.OS === 'web') {
      webSession = tokens;
      return;
    }

    await SecureStore.setItemAsync(
      SESSION_KEY,
      JSON.stringify(tokens),
      options
    );
  },

  async getTokens(): Promise<AuthTokens | null> {
    if (Platform.OS === 'web') {
      return webSession;
    }

    const value = await SecureStore.getItemAsync(
      SESSION_KEY,
      options
    );

    if (!value) {
      return null;
    }

    const tokens = JSON.parse(value) as AuthTokens;

    if (
      typeof tokens?.access !== 'string' ||
      typeof tokens?.refresh !== 'string'
    ) {
      throw new Error('Invalid stored session.');
    }

    return tokens;
  },

  async clearTokens(): Promise<void> {
    if (Platform.OS === 'web') {
      webSession = null;
      return;
    }

    await SecureStore.deleteItemAsync(
      SESSION_KEY,
      options
    );
  },
};