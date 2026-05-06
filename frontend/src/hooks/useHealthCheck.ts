import { useState, useEffect, useCallback } from 'react';
import { healthAPI } from '@/api/health';
import { HEALTH_CHECK_INTERVAL } from '@/constants/config';

export function useHealthCheck() {
  const [healthy, setHealthy] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  const check = useCallback(async () => {
    setLoading(true);
    try {
      const data = await healthAPI.check();
      setHealthy(data.status === 'healthy');
    } catch {
      setHealthy(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    check();
    const interval = setInterval(check, HEALTH_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [check]);

  return { healthy, loading, check };
}
