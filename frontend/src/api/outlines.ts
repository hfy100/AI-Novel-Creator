import { api, invalidateCache } from './client';
import type { Outline, OutlineCreate, OutlineUpdate, OutlineReorderItem } from '@/types';

export const outlineAPI = {
  list: (projectId: number) =>
    api<Outline[]>(`/api/v1/projects/${projectId}/outlines`),

  get: (outlineId: number) =>
    api<Outline>(`/api/v1/outlines/${outlineId}`),

  create: (projectId: number, data: OutlineCreate) => {
    invalidateCache('/outlines');
    return api<Outline>('/api/v1/outlines', {
      method: 'POST',
      body: JSON.stringify({ ...data, project_id: projectId }),
    });
  },

  update: (outlineId: number, data: OutlineUpdate) => {
    invalidateCache('/outlines');
    return api<Outline>(`/api/v1/outlines/${outlineId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: (outlineId: number) => {
    invalidateCache('/outlines');
    return api<void>(`/api/v1/outlines/${outlineId}`, { method: 'DELETE' });
  },

  convert: (outlineId: number) =>
    api<{ status: string; chapter_id: number; message: string }>(
      `/api/v1/outlines/${outlineId}/convert`,
      { method: 'POST' },
    ),

  reorder: (items: OutlineReorderItem[]) => {
    invalidateCache('/outlines');
    return api<{ status: string; message: string }>('/api/v1/outlines/reorder', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
  },
};
