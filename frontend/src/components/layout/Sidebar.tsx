import { useNavigate, useParams } from 'react-router-dom';
import {
  Home,
  FileEdit,
  Users,
  MessageSquare,
  PenTool,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: '项目概览', path: '' },
  { icon: FileEdit, label: '需求收集', path: '/collect' },
  { icon: Users, label: '角色管理', path: '/characters' },
  { icon: MessageSquare, label: '角色交互', path: '/interact' },
  { icon: PenTool, label: '内容编辑', path: '/edit' },
];

export function Sidebar() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  return (
    <nav className="flex h-full flex-col py-2">
      {navItems.map((item) => {
        const path = id ? `/project/${id}${item.path}` : '/';
        return (
          <button
            key={item.path || 'overview'}
            onClick={() => navigate(path)}
            className={cn(
              'flex w-full items-center gap-3 px-4 py-2 text-sm hover:bg-accent transition-colors',
              collapsed && 'justify-center px-2',
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </button>
        );
      })}

      <div className="flex-1" />

      <div className={cn('px-2', collapsed && 'flex justify-center')}>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleSidebar}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>
    </nav>
  );
}
