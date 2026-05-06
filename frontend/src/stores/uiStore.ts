import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  aiPanelOpen: boolean;
  autosaveInterval: number;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setAiPanelOpen: (open: boolean) => void;
  setAutosaveInterval: (interval: number) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      aiPanelOpen: false,
      autosaveInterval: 5000,
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setAiPanelOpen: (open) => set({ aiPanelOpen: open }),
      setAutosaveInterval: (interval) => set({ autosaveInterval: interval }),
    }),
    { name: 'novel-creator-ui' },
  ),
);
