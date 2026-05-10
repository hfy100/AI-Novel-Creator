import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  message?: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  message = '暂无数据',
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center dark:bg-gray-900">
      <Inbox className="h-12 w-12 text-muted-foreground/50 dark:text-gray-500" />
      <div>
        <p className="text-sm font-medium text-muted-foreground dark:text-gray-300">{message}</p>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground/70 dark:text-gray-400">{description}</p>
        )}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
