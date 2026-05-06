import { useState } from 'react';
import {
  Plus, MoreHorizontal, Pencil, Trash2, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import type { Chapter } from '@/types';
import { cn } from '@/lib/utils';

interface ChapterSidebarProps {
  chapters: Chapter[];
  selectedChapterId: number | null;
  onSelectChapter: (chapter: Chapter) => void;
  onCreateChapter: () => void;
  onDeleteChapter: (chapterId: number) => void;
  onRenameChapter: (chapterId: number, title: string) => void;
  hasUnsavedChanges: boolean;
}

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  draft: { label: '草稿', variant: 'outline' },
  in_progress: { label: '进行中', variant: 'secondary' },
  completed: { label: '已完成', variant: 'default' },
  review: { label: '审阅中', variant: 'secondary' },
};

export function ChapterSidebar({
  chapters, selectedChapterId, onSelectChapter, onCreateChapter,
  onDeleteChapter, onRenameChapter, hasUnsavedChanges,
}: ChapterSidebarProps) {
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);

  const handleStartRename = (chapter: Chapter) => {
    setRenamingId(chapter.id);
    setRenameValue(chapter.title);
  };

  const handleFinishRename = () => {
    if (renamingId && renameValue.trim()) {
      onRenameChapter(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };

  const handleSelect = (chapter: Chapter) => {
    if (hasUnsavedChanges) {
      if (!window.confirm('当前有未保存的更改，切换章节将丢失这些更改。是否继续？')) {
        return;
      }
    }
    onSelectChapter(chapter);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmId) {
      onDeleteChapter(deleteConfirmId);
      setDeleteConfirmId(null);
    }
  };

  return (
    <div className="flex h-full flex-col border-r bg-background">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <h2 className="text-sm font-semibold">章节目录</h2>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCreateChapter}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-1">
          {sortedChapters.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-muted-foreground">
              暂无章节，点击 + 创建
            </div>
          ) : (
            sortedChapters.map((chapter) => (
              <div
                key={chapter.id}
                className={cn(
                  'group flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm cursor-pointer',
                  'hover:bg-accent/50',
                  selectedChapterId === chapter.id && 'bg-accent text-accent-foreground',
                )}
                onClick={() => handleSelect(chapter)}
              >
                <ChevronRight className={cn(
                  'h-3 w-3 shrink-0 text-muted-foreground transition-transform',
                  selectedChapterId === chapter.id && 'rotate-90',
                )} />

                {renamingId === chapter.id ? (
                  <Input
                    className="h-6 flex-1 text-xs"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={handleFinishRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleFinishRename();
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{chapter.title}</div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <span>{chapter.word_count || 0}字</span>
                      {STATUS_MAP[chapter.status] && (
                        <Badge variant={STATUS_MAP[chapter.status].variant} className="h-4 px-1 text-[10px]">
                          {STATUS_MAP[chapter.status].label}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem onClick={() => handleStartRename(chapter)}>
                      <Pencil className="mr-2 h-3.5 w-3.5" /> 重命名
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => setDeleteConfirmId(chapter.id)}
                    >
                      <Trash2 className="mr-2 h-3.5 w-3.5" /> 删除
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      <Dialog open={deleteConfirmId !== null} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除章节</DialogTitle>
            <DialogDescription>确认删除当前章节？此操作不可撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>取消</Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
