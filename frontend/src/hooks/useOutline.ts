import { useState, useCallback } from 'react';
import { outlineAPI } from '@/api/outlines';
import { useProjectStore } from '@/stores/projectStore';
import type { OutlineCreate, OutlineUpdate, OutlineGenerateRequest, OutlineReorderItem } from '@/types';
import { contentAPI } from '@/api/content';

export function useOutline() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const {
    outlinesByProject,
    setOutlines,
  } = useProjectStore();

  const fetchOutlines = useCallback(async (projectId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await outlineAPI.list(projectId);
      setOutlines(projectId, data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载大纲失败');
      return [];
    } finally {
      setLoading(false);
    }
  }, [setOutlines]);

  const createOutline = useCallback(async (projectId: number, data: OutlineCreate) => {
    setLoading(true);
    setError(null);
    try {
      return await outlineAPI.create(projectId, data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建大纲失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateOutline = useCallback(async (outlineId: number, data: OutlineUpdate) => {
    setLoading(true);
    setError(null);
    try {
      return await outlineAPI.update(outlineId, data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新大纲失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteOutline = useCallback(async (outlineId: number) => {
    setLoading(true);
    setError(null);
    try {
      await outlineAPI.delete(outlineId);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除大纲失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const convertOutline = useCallback(async (outlineId: number) => {
    setLoading(true);
    setError(null);
    try {
      return await outlineAPI.convert(outlineId);
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const reorderOutlines = useCallback(async (items: OutlineReorderItem[]) => {
    setLoading(true);
    setError(null);
    try {
      await outlineAPI.reorder(items);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '排序失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const generateOutline = useCallback(async (data: OutlineGenerateRequest) => {
    setGenerating(true);
    setError(null);
    try {
      const result = await contentAPI.generateOutline(data);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI生成大纲失败');
      return null;
    } finally {
      setGenerating(false);
    }
  }, []);

  const getOutlines = useCallback(
    (projectId: number) => outlinesByProject[projectId] || [],
    [outlinesByProject],
  );

  return {
    loading,
    error,
    generating,
    getOutlines,
    fetchOutlines,
    createOutline,
    updateOutline,
    deleteOutline,
    convertOutline,
    reorderOutlines,
    generateOutline,
  };
}
