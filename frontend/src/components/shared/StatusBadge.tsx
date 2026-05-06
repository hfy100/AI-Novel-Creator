import { Badge } from '@/components/ui/badge';
import { STATUS_MAP } from '@/constants/status';
import { cn } from '@/lib/utils';

const colorMap: Record<string, string> = {
  green: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
  default: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const info = STATUS_MAP[status] || STATUS_MAP.active;
  return (
    <Badge
      variant="secondary"
      className={cn(colorMap[info.color] || colorMap.default, className)}
    >
      {info.text}
    </Badge>
  );
}
