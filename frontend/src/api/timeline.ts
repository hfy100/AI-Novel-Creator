import { api, invalidateCache } from './client';
import type { TimelineEvent, TimelineEventCreate, TimelineEventUpdate } from '@/types/timeline';

export const timelineAPI = {
  list: (projectId: number) =>
    api<TimelineEvent[]>(`/api/v1/projects/${projectId}/timeline-events`),

  get: (eventId: number) =>
    api<TimelineEvent>(`/api/v1/timeline-events/${eventId}`),

  create: (projectId: number, data: TimelineEventCreate) => {
    invalidateCache('/timeline-events');
    return api<TimelineEvent>(`/api/v1/projects/${projectId}/timeline-events`, {
      method: 'POST',
      body: JSON.stringify({ ...data, project_id: projectId }),
    });
  },

  update: (eventId: number, data: TimelineEventUpdate) => {
    invalidateCache('/timeline-events');
    return api<TimelineEvent>(`/api/v1/timeline-events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete: (eventId: number) => {
    invalidateCache('/timeline-events');
    return api<void>(`/api/v1/timeline-events/${eventId}`, { method: 'DELETE' });
  },

  reorder: (projectId: number, items: { id: number; order: number }[]) => {
    invalidateCache('/timeline-events');
    return api<{ status: string; message: string }>(
      `/api/v1/projects/${projectId}/timeline-events/reorder`,
      {
        method: 'PUT',
        body: JSON.stringify({ items }),
      },
    );
  },
};
