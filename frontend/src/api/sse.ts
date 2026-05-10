/**
 * SSE (Server-Sent Events) 客户端 — 带自动重连
 *
 * 用于 AI 生成的流式响应，实现打字机效果。
 * 使用 fetch + ReadableStream 实现，支持 POST 请求和自定义 headers。
 *
 * v1.1: 添加自动重连机制（指数退避，最大 3 次）
 */

import { API_BASE_URL, API_KEY } from '@/constants/config';

export interface SSEReconnectOptions {
  /** 是否启用自动重连（默认 true） */
  enabled?: boolean;
  /** 最大重试次数（默认 3） */
  maxRetries?: number;
  /** 初始退避延迟毫秒（默认 1000） */
  baseDelayMs?: number;
  /** 退避倍数（默认 2，即 1s → 2s → 4s） */
  backoffMultiplier?: number;
}

export interface SSEOptions {
  /** API 路径，如 '/api/v1/content/generate' */
  path: string;
  /** 请求体 */
  body: unknown;
  /** 收到消息回调 */
  onMessage: (data: string) => void;
  /** 错误回调（每次独立连接的错误都触发） */
  onError?: (error: Error) => void;
  /** 完成回调（正常完成时触发，不会在取消后触发） */
  onComplete?: () => void;
  /** 取消回调（用户主动取消或超时时触发，而非正常完成） */
  onCancel?: () => void;
  /** 重连中回调（UI 可据此显示重连提示） */
  onReconnecting?: (attempt: number, maxRetries: number, delayMs: number) => void;
  /** 重连失败回调（达到最大重试次数后触发） */
  onReconnectFailed?: () => void;
  /** 外部取消信号 */
  signal?: AbortSignal;
  /** 请求超时（默认 300s），每次重连独立计时 */
  timeout?: number;
  /** 重连配置 */
  reconnect?: SSEReconnectOptions;
}

interface SSEEvent {
  event?: string;
  data: string;
  id?: string;
  retry?: number;
}

// ---- 默认重连配置 ----
const DEFAULT_RECONNECT: Required<SSEReconnectOptions> = {
  enabled: true,
  maxRetries: 3,
  baseDelayMs: 1000,
  backoffMultiplier: 2,
};

/**
 * 解析 SSE 文本流
 */
function parseSSEStream(
  text: string,
  onEvent: (event: SSEEvent) => void,
): void {
  const lines = text.split('\n');
  let currentEvent: SSEEvent = { data: '' };
  let dataBuffer: string[] = [];

  for (const line of lines) {
    if (line === '') {
      if (dataBuffer.length > 0) {
        currentEvent.data = dataBuffer.join('\n');
        onEvent(currentEvent);
      }
      currentEvent = { data: '' };
      dataBuffer = [];
    } else if (line.startsWith('event:')) {
      currentEvent.event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataBuffer.push(line.slice(5).trimStart());
    } else if (line.startsWith('id:')) {
      currentEvent.id = line.slice(3).trim();
    } else if (line.startsWith('retry:')) {
      currentEvent.retry = parseInt(line.slice(6).trim(), 10);
    }
  }

  if (dataBuffer.length > 0) {
    currentEvent.data = dataBuffer.join('\n');
    onEvent(currentEvent);
  }
}

/**
 * 单次 SSE 连接的内部实现
 * @returns `"completed"` 正常完成, `"aborted"` 被取消, `"error"` 连接错误
 */
async function connectOnce(
  url: string,
  body: unknown,
  onMessage: (data: string) => void,
  onError: ((error: Error) => void) | undefined,
  controller: AbortController,
  lastEventId?: string,
): Promise<'completed' | 'aborted' | 'error'> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
    ...(API_KEY ? { 'X-API-Key': API_KEY } : {}),
  };

  // 如果上次有 Last-Event-ID，传给服务器以支持断点续传
  if (lastEventId) {
    headers['Last-Event-ID'] = lastEventId;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      const err = new Error(`SSE 请求失败 (${response.status}): ${errorBody || response.statusText}`);
      onError?.(err);
      // 非 2xx → 可能不需要重连（如 404/500），交由外层决定
      return 'error';
    }

    const reader = response.body?.getReader();
    if (!reader) {
      onError?.(new Error('浏览器不支持流式读取'));
      return 'error';
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const eventEndIndex = buffer.lastIndexOf('\n\n');
      if (eventEndIndex !== -1) {
        const completeEvents = buffer.substring(0, eventEndIndex);
        buffer = buffer.substring(eventEndIndex + 2);

        parseSSEStream(completeEvents, (event) => {
            if (event.event === 'error') {
            onError?.(new Error(event.data));
          } else if (event.data) {
            onMessage(event.data);
          }
        });
      }
    }

    // 处理残留 buffer
    if (buffer.trim()) {
      parseSSEStream(buffer, (event) => {
        if (event.data) onMessage(event.data);
      });
    }

    return 'completed';
  } catch (error) {
    if (controller.signal.aborted) {
      return 'aborted';
    }
    onError?.(error as Error);
    return 'error';
  }
}

/**
 * 连接 SSE 端点并处理流式响应 — 带自动重连
 *
 * @example
 * ```ts
 * const { promise, cancel } = connectSSE({
 *   path: '/api/v1/content/generate',
 *   body: { prompt: '写一段玄幻小说开头' },
 *   onMessage: (text) => setDraft(prev => prev + text),
 *   onReconnecting: (attempt, max, delay) => showToast(`重连中 ${attempt}/${max}...`),
 *   onComplete: () => setIsGenerating(false),
 * });
 *
 * // 取消
 * cancel();
 * ```
 */
export function connectSSE(options: SSEOptions): {
  promise: Promise<void>;
  cancel: () => void;
} {
  const controller = new AbortController();
  const {
    path,
    body,
    onMessage,
    onError,
    onComplete,
    onCancel,
    onReconnecting,
    onReconnectFailed,
    signal: externalSignal,
    timeout = 300_000,
  } = options;

  // 合并重连配置
  const rc: Required<SSEReconnectOptions> = {
    ...DEFAULT_RECONNECT,
    ...options.reconnect,
  };

  // 链接外部取消信号
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  const url = `${API_BASE_URL}${path}`;

  const promise = (async () => {
    let attempt = 0;
    let lastEventId: string | undefined;

    while (true) {
      // 每次连接独立超时
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const result = await connectOnce(
        url, body, onMessage, onError, controller, lastEventId,
      );

      clearTimeout(timeoutId);

      if (result === 'completed') {
        onComplete?.();
        return;
      }

      if (result === 'aborted') {
        onCancel?.();
        return;
      }

      // result === 'error' — 尝试重连
      if (!rc.enabled || attempt >= rc.maxRetries) {
        onReconnectFailed?.();
        // 最终也调用 cancel 回调，表示彻底失败
        onCancel?.();
        return;
      }

      attempt += 1;
      const delayMs = rc.baseDelayMs * Math.pow(rc.backoffMultiplier, attempt - 1);

      onReconnecting?.(attempt, rc.maxRetries, delayMs);

      await new Promise<void>((resolve) => {
        const id = setTimeout(resolve, delayMs);
        // 如果用户在等待期间取消，中断等待
        controller.signal.addEventListener('abort', () => {
          clearTimeout(id);
          resolve();
        }, { once: true });
      });

      // 等待期间用户取消了
      if (controller.signal.aborted) {
        onCancel?.();
        return;
      }
    }
  })();

  return {
    promise,
    cancel: () => controller.abort(),
  };
}
