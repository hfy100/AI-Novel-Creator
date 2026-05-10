import { api } from './client';
import type { AsyncTask } from '@/types';

export const taskAPI = {
  get: (taskId: string) =>
    api<AsyncTask>(`/api/v1/tasks/${taskId}`),

  list: () =>
    api<{ tasks: AsyncTask[] }>('/api/v1/tasks'),
};
