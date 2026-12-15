const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error(
    'EXPO_PUBLIC_API_URL is not configured.'
  );
}

export const ENV = {
  API_URL: apiUrl.replace(/\/+$/, ''),
  API_TIMEOUT: 15000,
} as const;