import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Settings, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUIStore, getEffectiveTheme } from '@/stores/uiStore';

interface TitleBarProps {
  projectName?: string;
  aiHealthy?: boolean | null;
}

export function TitleBar({ projectName, aiHealthy }: TitleBarProps) {
  const navigate = useNavigate();
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);

  return (
    <div className="flex w-full items-center gap-3">
      <div
        className="flex cursor-pointer items-center gap-2"
        onClick={() => navigate('/')}
      >
        <BookOpen className="h-5 w-5" />
        <span className="text-sm font-semibold">AI Novel Creator</span>
      </div>

      {projectName && (
        <span className="text-muted-foreground">/ {projectName}</span>
      )}

      <div className="flex-1" />

      <div className="flex items-center gap-1 text-xs">
        <span
          className={
            aiHealthy === null
              ? 'text-muted-foreground'
              : aiHealthy
                ? 'text-success'
                : 'text-destructive'
          }
        >
          AI {aiHealthy === null ? '...' : aiHealthy ? 'OK' : 'ERR'}
        </span>
      </div>

      <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
        <Plus className="h-4 w-4" />
      </Button>

      <Button variant="ghost" size="icon" onClick={toggleTheme}>
        {getEffectiveTheme(theme) === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </Button>

      <Button variant="ghost" size="icon">
        <Settings className="h-4 w-4" />
      </Button>
    </div>
  );
}
