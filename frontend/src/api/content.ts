import { api } from './client';
import type {
  ApiResponse,
  ContentGenerateRequest,
  NovelGenerateRequest,
  NovelGenerateResponse,
  AiEditRequest,
  QualityMetrics,
  TaskResponse,
} from '@/types';

export const contentAPI = {
  generate: (data: ContentGenerateRequest) =>
    api<ApiResponse>('/api/v1/content/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateOutline: (data: NovelGenerateRequest) =>
    api<ApiResponse>('/api/v1/content/generate-outline', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateNovel: (data: NovelGenerateRequest) =>
    api<NovelGenerateResponse>('/api/v1/content/generate-novel', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateNovelAsync: (data: NovelGenerateRequest) =>
    api<TaskResponse>('/api/v1/content/generate-novel-async', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  aiEdit: (data: AiEditRequest) =>
    api<ApiResponse>('/api/v1/content/ai-edit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  quality: (content: string) =>
    api<{ status: string; metrics: QualityMetrics }>('/api/v1/content/quality', {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
};

export const versionAPI = {
  list: (chapterId: number) =>
    api<import('@/types').VersionListResponse>(`/api/v1/chapters/${chapterId}/versions`),

  get: (chapterId: number, versionId: number) =>
    api<import('@/types').ChapterVersion>(`/api/v1/chapters/${chapterId}/versions/${versionId}`),

  restore: (chapterId: number, versionId: number) =>
    api<ApiResponse>(`/api/v1/chapters/${chapterId}/restore/${versionId}`, {
      method: 'POST',
    }),
};
