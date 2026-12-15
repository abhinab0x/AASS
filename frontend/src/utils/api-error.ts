import { isAxiosError } from 'axios';

export function getApiError(error: unknown): string {
  if (!isAxiosError(error)) {
    return 'Something went wrong. Please try again.';
  }

  if (!error.response) {
    return (
      'Unable to connect to AgroSense. ' +
      'Please check your internet connection.'
    );
  }

  const { status, data } = error.response;

  if (status === 429) {
    return 'Too many attempts. Please try again later.';
  }

  if (status >= 500) {
    return 'Our server is temporarily unavailable.';
  }

  if (typeof data?.detail === 'string') {
    return data.detail;
  }

  if (data && typeof data === 'object') {
    for (const value of Object.values(data)) {
      if (
        Array.isArray(value) &&
        typeof value[0] === 'string'
      ) {
        return value[0];
      }

      if (typeof value === 'string') {
        return value;
      }
    }
  }

  return 'Your request could not be completed.';
}