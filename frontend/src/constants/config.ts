export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// API Key 不再在前端配置 — 由 Nginx 代理层注入 X-API-Key header
// 如需本地开发直连后端，请在 .env.local 中设置 VITE_API_KEY（仅限开发环境）
export const API_KEY = import.meta.env.DEV
  ? (import.meta.env.VITE_API_KEY || '')
  : '';

export const PAGE_SIZES = {
  mobile: 576,
  tablet: 992,
  desktop: 1200,
} as const;

export const AUTOSAVE_DELAY = 5000;

export const TASK_POLL_INTERVAL = 2000;

export const HEALTH_CHECK_INTERVAL = 60000;
