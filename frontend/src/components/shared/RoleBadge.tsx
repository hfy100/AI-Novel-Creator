import { Badge } from '@/components/ui/badge';
import { ROLE_MAP } from '@/constants/roles';
import { cn } from '@/lib/utils';

const roleColorMap: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  green: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  cyan: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300',
};

interface RoleBadgeProps {
  role: string | null;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  if (!role) return null;
  const info = ROLE_MAP[role];
  if (!info) return <Badge variant="secondary">{role}</Badge>;

  return (
    <Badge
      variant="secondary"
      className={cn(roleColorMap[info.color] || '')}
    >
      {info.label}
    </Badge>
  );
}
