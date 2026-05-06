import { useState, useCallback } from 'react';
import { contentAPI } from '@/api/content';
import type { QualityMetrics } from '@/types';

export function useQualityAnalysis() {
  const [metrics, setMetrics] = useState<QualityMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyze = useCallback(async (content: string) => {
    if (!content.trim()) return null;
    setLoading(true);
    setError(null);
    try {
      const data = await contentAPI.quality(content);
      setMetrics(data.metrics);
      return data.metrics;
    } catch (err) {
      setError(err instanceof Error ? err.message : '质量分析失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setMetrics(null);
    setError(null);
  }, []);

  return {
    metrics,
    loading,
    error,
    analyze,
    clear,
  };
}
