import { api, invalidateCache } from './client';
import type { Character, CharacterCreate, CharacterUpdate } from '@/types';

export const characterAPI = {
  list: (projectId: number) =>
    api<Character[]>(`/api/v1/projects/${projectId}/characters`),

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
