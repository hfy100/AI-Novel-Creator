import { api } from './client';
import type { AsyncTask, TaskResponse, ApiResponse, WorldbuildingGenerateRequest, CharacterGenerateRequest } from '@/types';

export const taskAPI = {
  get: (taskId: string) =>
    api<AsyncTask>(`/api/v1/tasks/${taskId}`),

  list: () =>
    api<{ tasks: AsyncTask[] }>('/api/v1/tasks'),
};

export const worldbuildingAPI = {
  generate: (data: WorldbuildingGenerateRequest) =>
    api<ApiResponse>('/api/v1/worldbuilding/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  generateAsync: (data: WorldbuildingGenerateRequest) =>
    api<TaskResponse>('/api/v1/worldbuilding/generate-async', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const characterGenAPI = {
  generate: (data: CharacterGenerateRequest) =>
    api<ApiResponse>('/api/v1/characters/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  generateAsync: (data: CharacterGenerateRequest) =>
    api<TaskResponse>('/api/v1/characters/generate-async', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
