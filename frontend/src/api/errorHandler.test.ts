import { describe, it, expect } from 'vitest';
import { handleApiError, getErrorMessage } from '@/api/errorHandler';
import { ApiError } from '@/api/client';

describe('handleApiError', () => {
  it('handles network error (status 0)', () => {
    const result = handleApiError(new ApiError(0, 'Network Error', ''));
    expect(result.level).toBe('toast');
    expect(result.message).toContain('网络');
  });

  it('handles 400 bad request', () => {
    const result = handleApiError(new ApiError(400, 'Bad Request', ''));
    expect(result.level).toBe('toast');
  });

  it('handles 401 unauthorized', () => {
    const result = handleApiError(new ApiError(401, 'Unauthorized', ''));
    expect(result.level).toBe('redirect');
    expect(result.message).toContain('登录');
  });

  it('handles 404 not found', () => {
    const result = handleApiError(new ApiError(404, 'Not Found', ''));
    expect(result.level).toBe('toast');
    expect(result.message).toContain('不存在');
  });

  it('handles 429 rate limit', () => {
    const result = handleApiError(new ApiError(429, 'Too Many Requests', ''));
    expect(result.level).toBe('toast');
    expect(result.message).toContain('频繁');
  });

  it('handles 500 server error', () => {
    const result = handleApiError(new ApiError(500, 'Internal Server Error', ''));
    expect(result.level).toBe('notification');
    expect(result.message).toContain('服务器');
  });

  it('handles 503 service unavailable', () => {
    const result = handleApiError(new ApiError(503, 'Service Unavailable', ''));
    expect(result.level).toBe('notification');
    expect(result.message).toContain('不可用');
  });

  it('handles unknown error', () => {
    const result = handleApiError(new Error('something'));
    expect(result.level).toBe('toast');
  });
});

describe('getErrorMessage', () => {
  it('returns user-friendly message', () => {
    expect(getErrorMessage(new ApiError(0, '', ''))).toContain('网络');
    expect(getErrorMessage(new ApiError(404, '', ''))).toContain('不存在');
  });
});
