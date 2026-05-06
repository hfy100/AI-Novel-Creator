import { api, invalidateCache } from './client';
import type { Project, ProjectCreate, ProjectUpdate, PaginatedResponse } from '@/types';

export const projectAPI = {
  list: (skip = 0, limit = 100) =>
    api<PaginatedResponse<Project>>(`/api/v1/projects?skip=${skip}&limit=${limit}`),

  get: (id: number) =>
    api<Project>(`/api/v1/projects/${id}`),

  create: (data: ProjectCreate) => {
    invalidateCache('/projects');
    return api<Project>('/api/v1/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: (id: number, data: ProjectUpdate) => {
    invalidateCache('/projects');
    return api<Project>(`/api/v1/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: (id: number) => {
    invalidateCache('/projects');
    return api<void>(`/api/v1/projects/${id}`, { method: 'DELETE' });
  },
};
