/**
 * 统一 API 错误处理
 *
 * 根据错误状态码自动选择合适的展示方式：
 * - toast: 轻量提示
 * - notification: 重要通知
 * - redirect: 页面跳转
 * - silent: 静默处理
 */

import { ApiError } from './client';

export type ErrorLevel = 'toast' | 'notification' | 'redirect' | 'silent';

export interface HandledError {
  level: ErrorLevel;
  message: string;
  action?: string;
}

/**
 * 根据错误类型确定处理级别和用户友好消息
 */
export function handleApiError(error: unknown): HandledError {
  if (!(error instanceof ApiError)) {
    return {
      level: 'toast',
      message: '发生了未知错误，请稍后重试',
    };
  }

  switch (error.status) {
    case 0:
      return {
        level: 'toast',
        message: '网络连接失败，请检查网络后重试',
        action: '重试',
      };

    case 400:
      return {
        level: 'toast',
        message: extractDetail(error.body) || '请求参数有误',
      };

    case 401:
      return {
        level: 'redirect',
        message: '登录已过期，请重新登录',
        action: '/login',
      };

    case 403:
      return {
        level: 'notification',
        message: '没有权限执行此操作',
      };

    case 404:
      return {
        level: 'toast',
        message: '请求的资源不存在',
      };

    case 422:
      return {
        level: 'toast',
        message: extractDetail(error.body) || '提交的数据验证失败',
      };

    case 429:
      return {
        level: 'toast',
        message: '操作过于频繁，请稍后重试',
      };

    case 500:
      return {
        level: 'notification',
        message: '服务器内部错误，请稍后重试',
      };

    case 502:
    case 503:
    case 504:
      return {
        level: 'notification',
        message: '服务暂时不可用，请稍后重试',
      };

    default:
      return {
        level: 'notification',
        message: error.message || '请求失败，请稍后重试',
      };
  }
}

/**
 * 从错误响应体中提取 detail 字段
 */
function extractDetail(body: string): string | null {
  try {
    const parsed = JSON.parse(body);
    if (parsed.detail) return parsed.detail;
    if (parsed.message) return parsed.message;
    if (parsed.error) return parsed.error;
  } catch {
    // Not JSON
  }
  return null;
}

/**
 * 获取用户友好的错误消息
 */
export function getErrorMessage(error: unknown): string {
  return handleApiError(error).message;
}
