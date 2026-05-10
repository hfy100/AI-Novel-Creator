import { api, invalidateCache } from './client';
import type { Chapter, ChapterCreate, ChapterUpdate } from '@/types';

export const chapterAPI = {
  list: async (projectId: number): Promise<Chapter[]> => {
    const data = await api<{items: Chapter[]; total: number}>(`/api/v1/projects/${projectId}/chapters`);
    return Array.isArray(data) ? data : (data.items || []);
  },

  get: (chapterId: number) =>
    api<Chapter>(`/api/v1/chapters/${chapterId}`),

  create: (data: ChapterCreate) => {
    invalidateCache('/chapters');
    return api<Chapter>('/api/v1/chapters', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: (chapterId: number, data: ChapterUpdate) => {
    invalidateCache('/chapters');
    return api<Chapter>(`/api/v1/chapters/${chapterId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: (chapterId: number) => {
    invalidateCache('/chapters');
    return api<void>(`/api/v1/chapters/${chapterId}`, { method: 'DELETE' });
  },
};
