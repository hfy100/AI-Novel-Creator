import { useState } from 'react';
import {
  Plus, MoreHorizontal, Pencil, Trash2, ChevronRight, GripVertical,
} from 'lucide-react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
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
  onReorderChapters?: (reordered: Chapter[]) => void;
  hasUnsavedChanges: boolean;
}

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  draft: { label: '草稿', variant: 'outline' },
  in_progress: { label: '进行中', variant: 'secondary' },
  completed: { label: '已完成', variant: 'default' },
  review: { label: '审阅中', variant: 'secondary' },
};

/** 可排序的单个章节项 */
function SortableChapterItem({
  chapter, isSelected, onSelect, onStartRename, onDelete, isRenaming,
  renameValue, onRenameChange, onRenameFinish, onRenameCancel,
}: {
  chapter: Chapter;
  isSelected: boolean;
  onSelect: () => void;
  onStartRename: () => void;
  onDelete: () => void;
  isRenaming: boolean;
  renameValue: string;
  onRenameChange: (v: string) => void;
  onRenameFinish: () => void;
  onRenameCancel: () => void;
}) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: chapter.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      role="button"
      tabIndex={0}
      aria-selected={isSelected}
      className={cn(
        'group flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm cursor-pointer',
        'hover:bg-accent/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1',
        isSelected && 'bg-accent text-accent-foreground',
      )}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      {/* 拖拽手柄 */}
      <button
        className="cursor-grab shrink-0 text-muted-foreground opacity-0 group-hover:opacity-60 hover:!opacity-100"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <ChevronRight className={cn(
        'h-3 w-3 shrink-0 text-muted-foreground transition-transform',
        isSelected && 'rotate-90',
      )} />

      {isRenaming ? (
        <Input
          className="h-6 flex-1 text-xs"
          value={renameValue}
          onChange={(e) => onRenameChange(e.target.value)}
          onBlur={onRenameFinish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onRenameFinish();
            if (e.key === 'Escape') onRenameCancel();
          }}
          autoFocus
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <div className="min-w-0 flex-1">
          <div className="truncate" aria-label={chapter.title}>{chapter.title}</div>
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
          <DropdownMenuItem onClick={onStartRename}>
            <Pencil className="mr-2 h-3.5 w-3.5" /> 重命名
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" /> 删除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function ChapterSidebar({
  chapters, selectedChapterId, onSelectChapter, onCreateChapter,
  onDeleteChapter, onRenameChapter, onReorderChapters, hasUnsavedChanges,
}: ChapterSidebarProps) {
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedChapters.findIndex((c) => c.id === active.id);
    const newIndex = sortedChapters.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder
    const reordered = [...sortedChapters];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    // Update order values
    const updated = reordered.map((c, i) => ({ ...c, order: i }));
    onReorderChapters?.(updated);
  };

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
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sortedChapters.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                {sortedChapters.map((chapter) => (
                  <SortableChapterItem
                    key={chapter.id}
                    chapter={chapter}
                    isSelected={selectedChapterId === chapter.id}
                    onSelect={() => handleSelect(chapter)}
                    onStartRename={() => handleStartRename(chapter)}
                    onDelete={() => setDeleteConfirmId(chapter.id)}
                    isRenaming={renamingId === chapter.id}
                    renameValue={renameValue}
                    onRenameChange={setRenameValue}
                    onRenameFinish={handleFinishRename}
                    onRenameCancel={() => setRenamingId(null)}
                  />
                ))}
              </SortableContext>
            </DndContext>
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
