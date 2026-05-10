/**
 * API 模块统一入口
 *
 * 所有 API 模块从此处导出，方便统一管理和 tree-shaking。
 */

// Core
export { api, invalidateCache, ApiError } from './client';

// SSE
export { connectSSE } from './sse';
export type { SSEOptions } from './sse';

// Error handling
export { handleApiError, getErrorMessage } from './errorHandler';
export type { ErrorLevel, HandledError } from './errorHandler';

// Domain modules
export { projectAPI } from './projects';
export { characterAPI, characterGenAPI } from './characters';
export { chapterAPI } from './chapters';
export { outlineAPI } from './outlines';
export { contentAPI } from './content';
export { versionAPI } from './versions';
export { worldbuildingAPI } from './worldbuilding';
export { taskAPI } from './tasks';
export { interactAPI } from './interact';
export { exportAPI } from './export';
export { healthAPI } from './health';
