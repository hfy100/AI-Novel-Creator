import { useState, useCallback } from 'react';
import { timelineAPI } from '@/api/timeline';
import type { TimelineEventCreate, TimelineEventUpdate } from '@/types/timeline';
import type { TimelineEvent } from '@/types/timeline';

export function useTimeline() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<TimelineEvent[]>([]);

  const fetchEvents = useCallback(async (projectId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await timelineAPI.list(projectId);
      setEvents(data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载时间线失败');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const createEvent = useCallback(async (projectId: number, data: TimelineEventCreate) => {
    setLoading(true);
    setError(null);
    try {
      const event = await timelineAPI.create(projectId, data);
      setEvents((prev) => [...prev, event]);
      return event;
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建时间线事件失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateEvent = useCallback(async (eventId: number, data: TimelineEventUpdate) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await timelineAPI.update(eventId, data);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? updated : e)));
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新时间线事件失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteEvent = useCallback(async (eventId: number) => {
    setLoading(true);
    setError(null);
    try {
      await timelineAPI.delete(eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除时间线事件失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    events,
    fetchEvents,
    createEvent,
    updateEvent,
    deleteEvent,
  };
}
