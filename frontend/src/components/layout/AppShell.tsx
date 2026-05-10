import { useEffect } from 'react';
import { useUIStore, getEffectiveTheme } from '@/stores/uiStore';
import { cn } from '@/lib/utils';

interface AppShellProps {
  children: React.ReactNode;
  titleBar?: React.ReactNode;
  sidebar?: React.ReactNode;
  statusBar?: React.ReactNode;
}

export function AppShell({ children, titleBar, sidebar, statusBar }: AppShellProps) {
  const theme = useUIStore((s) => s.theme);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    const root = document.documentElement;
    const effective = getEffectiveTheme(theme);
    if (effective === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {titleBar && (
        <header className="flex h-14 shrink-0 items-center border-b bg-background px-4">
          {titleBar}
        </header>
      )}

      <div className="flex flex-1 overflow-hidden">
        {sidebar && (
          <aside
            className={cn(
              'shrink-0 border-r bg-surface transition-all duration-200',
              sidebarCollapsed ? 'w-14' : 'w-60',
            )}
          >
            {sidebar}
          </aside>
        )}

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>

      {statusBar && (
        <footer className="flex h-7 shrink-0 items-center border-t bg-surface px-4 text-xs text-muted-foreground">
          {statusBar}
        </footer>
      )}
    </div>
  );
}
