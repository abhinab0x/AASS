import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Palette } from '@/constants/design';
import { useAuthStore } from '@/stores/auth.store';

export default function RootLayout() {
  const status = useAuthStore((state) => state.status);

  const restoreSession = useAuthStore(
    (state) => state.restoreSession
  );

  const isAuthenticated =
    status === 'authenticated';

  const isUnauthenticated =
    status === 'unauthenticated';

  const isRestoring =
    status === 'initializing' ||
    status === 'unavailable';

  useEffect(() => {
    if (
      useAuthStore.getState().status === 'initializing'
    ) {
      void restoreSession();
    }
  }, [restoreSession]);

  return (
    <>
      <StatusBar style="dark" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: Palette.background,
          },
        }}
      >
        <Stack.Protected guard={isRestoring}>
          <Stack.Screen name="session" />
        </Stack.Protected>

        <Stack.Protected guard={isUnauthenticated}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}