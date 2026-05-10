import { api, invalidateCache } from './client';
import type { Character, CharacterCreate, CharacterUpdate, ApiResponse, TaskResponse, CharacterGenerateRequest } from '@/types';

export const characterAPI = {
  list: async (projectId: number): Promise<Character[]> => {
    const data = await api<{items: Character[]; total: number}>(`/api/v1/projects/${projectId}/characters`);
    return Array.isArray(data) ? data : (data.items || []);
  },

  get: (projectId: number, characterId: number) =>
    api<Character>(`/api/v1/projects/${projectId}/characters/${characterId}`),

  create: (projectId: number, data: CharacterCreate) => {
    invalidateCache('/characters');
    return api<Character>(`/api/v1/projects/${projectId}/characters`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: (projectId: number, characterId: number, data: CharacterUpdate) => {
    invalidateCache('/characters');
    return api<Character>(`/api/v1/projects/${projectId}/characters/${characterId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: (projectId: number, characterId: number) => {
    invalidateCache('/characters');
    return api<void>(`/api/v1/projects/${projectId}/characters/${characterId}`, {
      method: 'DELETE',
    });
  },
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
