
import { useState, type ReactNode } from 'react';

import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import { isAxiosError } from 'axios';

import { useAuthStore } from '@/stores/auth.store';


// ==========================================
// QUERY CLIENT CONFIGURATION
// ==========================================

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,

        gcTime: 5 * 60 * 1000,

        refetchOnWindowFocus: false,

        refetchOnReconnect: true,

        retry: (failureCount, error) => {
          if (isAxiosError(error)) {
            const status = error.response?.status;

            if (
              status !== undefined &&
              status >= 400 &&
              status < 500
            ) {
              return false;
            }

            return failureCount < 2;
          }

          return false;
        },
      },

      mutations: {
        retry: false,
      },
    },
  });
}


// ==========================================
// PROVIDER TYPES
// ==========================================

interface QueryProviderProps {
  children: ReactNode;
}


// ==========================================
// SESSION-SCOPED QUERY CLIENT
// ==========================================

function SessionQueryProvider({
  children,
}: QueryProviderProps) {

  const [queryClient] = useState(
    createQueryClient
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}


// ==========================================
// APPLICATION QUERY PROVIDER
// ==========================================

export default function QueryProvider({
  children,
}: QueryProviderProps) {

  const status = useAuthStore(
    (state) => state.status
  );

  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const sessionKey =
    status === 'authenticated' &&
    userId !== undefined
      ? `user-${userId}`
      : 'guest';

  return (
    <SessionQueryProvider key={sessionKey}>
      {children}
    </SessionQueryProvider>
  );
}
