import { api } from './client';
import type { VersionListResponse, ChapterVersion, ApiResponse } from '@/types';

export const versionAPI = {
  list: (chapterId: number) =>
    api<VersionListResponse>(`/api/v1/chapters/${chapterId}/versions`),

  get: (chapterId: number, versionId: number) =>
    api<ChapterVersion>(`/api/v1/chapters/${chapterId}/versions/${versionId}`),

  restore: (chapterId: number, versionId: number) =>
    api<ApiResponse>(`/api/v1/chapters/${chapterId}/restore/${versionId}`, {
      method: 'POST',
    }),
};
