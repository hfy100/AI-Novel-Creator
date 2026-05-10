import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore, getEffectiveTheme } from '@/stores/uiStore';

describe('uiStore', () => {
  beforeEach(() => {
    useUIStore.setState({
      theme: 'system',
      sidebarCollapsed: false,
      aiPanelOpen: false,
      autosaveInterval: 5000,
      commandOpen: false,
    });
  });

  it('has default values', () => {
    const state = useUIStore.getState();
    expect(state.theme).toBe('system');
    expect(state.sidebarCollapsed).toBe(false);
    expect(state.aiPanelOpen).toBe(false);
    expect(state.autosaveInterval).toBe(5000);
  });

  it('toggles theme from light to dark', () => {
    useUIStore.setState({ theme: 'light' });
    useUIStore.getState().toggleTheme();
    expect(useUIStore.getState().theme).toBe('dark');
  });

  it('toggles theme from dark to light', () => {
    useUIStore.getState().setTheme('dark');
    useUIStore.getState().toggleTheme();
    expect(useUIStore.getState().theme).toBe('light');
  });

  it('sets specific theme', () => {
    useUIStore.getState().setTheme('system');
    expect(useUIStore.getState().theme).toBe('system');
  });

  it('toggles sidebar', () => {
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().sidebarCollapsed).toBe(true);
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().sidebarCollapsed).toBe(false);
  });

  it('sets sidebar collapsed', () => {
    useUIStore.getState().setSidebarCollapsed(true);
    expect(useUIStore.getState().sidebarCollapsed).toBe(true);
  });

  it('sets AI panel open', () => {
    useUIStore.getState().setAiPanelOpen(true);
    expect(useUIStore.getState().aiPanelOpen).toBe(true);
  });

  it('sets autosave interval', () => {
    useUIStore.getState().setAutosaveInterval(10000);
    expect(useUIStore.getState().autosaveInterval).toBe(10000);
  });

  it('sets command open', () => {
    useUIStore.getState().setCommandOpen(true);
    expect(useUIStore.getState().commandOpen).toBe(true);
  });
});

describe('getEffectiveTheme', () => {
  it('returns light for light', () => {
    expect(getEffectiveTheme('light')).toBe('light');
  });

  it('returns dark for dark', () => {
    expect(getEffectiveTheme('dark')).toBe('dark');
  });

  it('returns light or dark for system', () => {
    const result = getEffectiveTheme('system');
    expect(['light', 'dark']).toContain(result);
  });
});
