export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const PAGE_SIZES = {
  mobile: 576,
  tablet: 992,
  desktop: 1200,
} as const;

export const AUTOSAVE_DELAY = 5000;

export const TASK_POLL_INTERVAL = 2000;

export const HEALTH_CHECK_INTERVAL = 60000;
