import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark' | 'system';

interface UIState {
  theme: Theme;
  sidebarCollapsed: boolean;
  aiPanelOpen: boolean;
  autosaveInterval: number;
  commandOpen: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setAiPanelOpen: (open: boolean) => void;
  setAutosaveInterval: (interval: number) => void;
  setCommandOpen: (open: boolean) => void;
}

/** 获取系统主题偏好 */
function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** 获取实际生效的主题 */
export function getEffectiveTheme(theme: Theme): 'light' | 'dark' {
  return theme === 'system' ? getSystemTheme() : theme;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'system',
      sidebarCollapsed: false,
      aiPanelOpen: false,
      autosaveInterval: 5000,
      commandOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => {
          const effective = getEffectiveTheme(state.theme);
          return { theme: effective === 'light' ? 'dark' : 'light' };
        }),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setAiPanelOpen: (open) => set({ aiPanelOpen: open }),
      setAutosaveInterval: (interval) => set({ autosaveInterval: interval }),
      setCommandOpen: (open) => set({ commandOpen: open }),
    }),
    { name: 'novel-creator-ui' },
  ),
);
