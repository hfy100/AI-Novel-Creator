import { useState, useEffect, useCallback, useRef } from 'react';
import { taskAPI } from '@/api/tasks';
import type { AsyncTask } from '@/types';
import { TASK_POLL_INTERVAL } from '@/constants/config';

interface UseAsyncTaskOptions {
  autoPoll?: boolean;
  pollInterval?: number;
}

export function useAsyncTask(options: UseAsyncTaskOptions = {}) {
  const { autoPoll = true, pollInterval = TASK_POLL_INTERVAL } = options;
  const [task, setTask] = useState<AsyncTask | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const pollTask = useCallback(async (taskId: string) => {
    try {
      const data = await taskAPI.get(taskId);
      setTask(data);

      if (data.status === 'completed' || data.status === 'failed') {
        clearPolling();
        setLoading(false);
        if (data.status === 'failed') {
          setError(data.error || '任务失败');
        }
        return data;
      }
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '轮询任务失败');
      clearPolling();
      setLoading(false);
      return null;
    }
  }, [clearPolling]);

  const startTask = useCallback(async (taskId: string) => {
    setLoading(true);
    setError(null);
    setTask(null);

    const initial = await pollTask(taskId);
    if (initial && autoPoll && initial.status !== 'completed' && initial.status !== 'failed') {
      intervalRef.current = setInterval(() => pollTask(taskId), pollInterval);
    }

    return initial;
  }, [pollTask, autoPoll, pollInterval]);

  useEffect(() => {
    return clearPolling;
  }, [clearPolling]);

  return {
    task,
    loading,
    error,
    startTask,
    pollTask,
    clearPolling,
  };
}
