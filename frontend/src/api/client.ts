import { API_BASE_URL, API_KEY } from '@/constants/config';

const cache = new Map<string, { data: unknown; expiry: number }>();
const CACHE_TTL = 5 * 60 * 1000;

function getCacheKey(url: string, method: string): string {
  return `${method}:${url}`;
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.includes(prefix)) {
      cache.delete(key);
    }
  }
}

export class ApiError extends Error {
  status: number;
  statusText: string;
  body: string;

  constructor(status: number, statusText: string, body: string) {
    super(`API Error ${status}: ${statusText}`);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.body = body;
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const method = (options.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const cached = cache.get(getCacheKey(url, method));
    if (cached && cached.expiry > Date.now()) {
      return cached.data as T;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 300000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(API_KEY ? { 'X-API-Key': API_KEY } : {}),
        ...options.headers,
      },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new ApiError(response.status, response.statusText, errorBody);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const data: T = await response.json();

    if (method === 'GET') {
      cache.set(getCacheKey(url, method), { data, expiry: Date.now() + CACHE_TTL });
    }

    return data;
  } catch (error) {
    clearTimeout(timeout);
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'Network Error', String(error));
  }
}
