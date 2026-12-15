import { create } from 'axios';

import { ENV } from '@/config/env';

export const apiClient = create({
  baseURL: ENV.API_URL,
  timeout: ENV.API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});