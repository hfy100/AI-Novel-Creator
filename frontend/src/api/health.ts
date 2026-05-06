import { api } from './client';
import type { HealthResponse } from '@/types';

export const healthAPI = {
  check: () =>
    api<HealthResponse>('/api/v1/health'),
  minimax: () =>
    api<HealthResponse>('/api/v1/health/minimax'),
};
