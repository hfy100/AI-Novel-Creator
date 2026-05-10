import { api } from './client';
import type { ApiResponse, TaskResponse, WorldbuildingGenerateRequest } from '@/types';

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
