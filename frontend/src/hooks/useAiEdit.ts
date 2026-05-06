import { useState, useCallback } from 'react';
import { contentAPI } from '@/api/content';
import type { AiEditRequest } from '@/types';

export function useAiEdit() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentAction, setCurrentAction] = useState<string | null>(null);

  const execute = useCallback(async (request: AiEditRequest) => {
    setLoading(true);
    setError(null);
    setCurrentAction(request.action);
    try {
      const data = await contentAPI.aiEdit(request);
      if (data.status === 'success') {
        return data;
      }
      setError('AI编辑操作失败');
      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI编辑失败');
      return null;
    } finally {
      setLoading(false);
      setCurrentAction(null);
    }
  }, []);

  return {
    loading,
    error,
    currentAction,
    execute,
  };
}
