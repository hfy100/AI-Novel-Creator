import { useState, useCallback } from 'react';
import { versionAPI } from '@/api/versions';
import type { VersionListItem, VersionListResponse } from '@/types';

export function useVersionHistory() {
  const [versions, setVersions] = useState<VersionListItem[]>([]);
  const [versionInfo, setVersionInfo] = useState<VersionListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchVersions = useCallback(async (chapterId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await versionAPI.list(chapterId);
      setVersionInfo(data);
      setVersions(data.versions || []);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载版本失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const restoreVersion = useCallback(async (chapterId: number, versionId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await versionAPI.restore(chapterId, versionId);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '恢复版本失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    versions,
    versionInfo,
    loading,
    error,
    fetchVersions,
    restoreVersion,
  };
}
