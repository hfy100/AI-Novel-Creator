import { Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AiGeneratingIndicatorProps {
  visible: boolean;
  message?: string;
  className?: string;
}

export function AiGeneratingIndicator({
  visible,
  message = 'AI 生成中...',
  className,
}: AiGeneratingIndicatorProps) {
  if (!visible) return null;

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-md bg-ai-generated/10 px-3 py-2 text-sm text-ai-generated',
        className,
      )}
    >
      <Sparkles className="h-4 w-4" />
      <span>{message}</span>
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
    </div>
  );
}
