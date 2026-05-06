import { useState, useCallback } from 'react';
import { chapterAPI } from '@/api/chapters';
import { useProjectStore } from '@/stores/projectStore';
import type { ChapterCreate, ChapterUpdate } from '@/types';

export function useChapter() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    chaptersByProject,
    setChapters,
    addChapter,
    updateChapter,
    removeChapter,
  } = useProjectStore();

  const fetchChapters = useCallback(async (projectId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await chapterAPI.list(projectId);
      setChapters(projectId, data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载章节失败');
      return [];
    } finally {
      setLoading(false);
    }
  }, [setChapters]);

  const fetchChapter = useCallback(async (chapterId: number) => {
    setLoading(true);
    setError(null);
    try {
      return await chapterAPI.get(chapterId);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载章节失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const createChapter = useCallback(async (data: ChapterCreate) => {
    setLoading(true);
    setError(null);
    try {
      const chapter = await chapterAPI.create(data);
      addChapter(data.project_id, chapter);
      return chapter;
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建章节失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [addChapter]);

  const updateChapterById = useCallback(async (
    projectId: number,
    chapterId: number,
    data: ChapterUpdate,
  ) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await chapterAPI.update(chapterId, data);
      updateChapter(projectId, chapterId, updated);
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新章节失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [updateChapter]);

  const deleteChapter = useCallback(async (projectId: number, chapterId: number) => {
    setLoading(true);
    setError(null);
    try {
      await chapterAPI.delete(chapterId);
      removeChapter(projectId, chapterId);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除章节失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, [removeChapter]);

  const getChapters = useCallback(
    (projectId: number) => chaptersByProject[projectId] || [],
    [chaptersByProject],
  );

  return {
    loading,
    error,
    getChapters,
    fetchChapters,
    fetchChapter,
    createChapter,
    updateChapter: updateChapterById,
    deleteChapter,
  };
}
