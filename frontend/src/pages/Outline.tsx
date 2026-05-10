import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Sparkles,
  Trash2,
  FileText,
  Pencil,
  GripVertical,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { PageContainer } from '@/components/layout/PageContainer';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { AiGeneratingIndicator } from '@/components/shared/AiGeneratingIndicator';
import { BackButton } from '@/components/shared/BackButton';
import { useOutline } from '@/hooks/useOutline';
import { useProject } from '@/hooks/useProject';
import type { Outline, OutlineCreate, OutlineUpdate, OutlineReorderItem } from '@/types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const statusLabels: Record<string, string> = {
  pending: '待处理',
  converted: '已转化',
  active: '进行中',
  completed: '已完成',
};

const statusColors: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  pending: 'secondary',
  converted: 'default',
  active: 'outline',
  completed: 'default',
};

// Sortable outline item component
function SortableOutlineItem({
  outline,
  index,
  onEdit,
  onDelete,
  onConvert,
}: {
  outline: Outline;
  index: number;
  onEdit: (outline: Outline) => void;
  onDelete: (id: number) => void;
  onConvert: (id: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: outline.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card ref={setNodeRef} style={style} className="transition-shadow hover:shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Drag handle */}
          <div
            className="mt-1 cursor-grab touch-none text-muted-foreground hover:text-foreground"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </div>

          {/* Order indicator */}
          <span className="mt-1 text-xs font-medium text-muted-foreground">
            {index + 1}
          </span>

          {/* Content */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-medium">{outline.title}</h3>
              <Badge variant={statusColors[outline.status] || 'secondary'}>
                {statusLabels[outline.status] || outline.status}
              </Badge>
              {outline.estimated_word_count > 0 && (
                <span className="text-xs text-muted-foreground">
                  预估 {outline.estimated_word_count} 字
                </span>
              )}
            </div>
            {outline.description && (
              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                {outline.description}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex shrink-0 gap-1">
            {outline.status !== 'converted' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onConvert(outline.id)}
                title="转为章节"
              >
                <FileText className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(outline)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(outline.id)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const OutlinePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const { fetchProject, currentProject } = useProject();
  const {
    loading,
    generating,
    getOutlines,
    fetchOutlines,
    createOutline,
    updateOutline,
    deleteOutline,
    convertOutline,
    reorderOutlines,
    generateOutline,
  } = useOutline();

  const outlines = getOutlines(projectId);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Outline | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [batchGenerateOpen, setBatchGenerateOpen] = useState(false);
  const [batchCount, setBatchCount] = useState('3');

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newWordCount, setNewWordCount] = useState('');
  const [newStatus, setNewStatus] = useState('pending');

  // Edit form state
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editWordCount, setEditWordCount] = useState('');
  const [editStatus, setEditStatus] = useState('');

  useEffect(() => {
    if (projectId) {
      fetchProject(projectId);
      fetchOutlines(projectId);
    }
  }, [projectId, fetchProject, fetchOutlines]);

  const sortedOutlines = [...outlines].sort((a, b) => a.order - b.order);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Calculate total estimated word count
  const totalEstimatedWords = sortedOutlines.reduce(
    (sum, o) => sum + (o.estimated_word_count || 0),
    0,
  );

  // Handlers
  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const data: OutlineCreate = {
      title: newTitle.trim(),
      description: newDesc.trim() || undefined,
      estimated_word_count: Number(newWordCount) || 0,
    };
    const result = await createOutline(projectId, data);
    if (result) {
      setCreateOpen(false);
      resetCreateForm();
      fetchOutlines(projectId);
    }
  };

  const resetCreateForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewWordCount('');
    setNewStatus('pending');
  };

  const handleEditOpen = (outline: Outline) => {
    setEditTarget(outline);
    setEditTitle(outline.title);
    setEditDesc(outline.description || '');
    setEditWordCount(String(outline.estimated_word_count || ''));
    setEditStatus(outline.status || 'pending');
  };

  const handleEditSave = async () => {
    if (!editTarget || !editTitle.trim()) return;
    const data: OutlineUpdate = {
      title: editTitle.trim(),
      description: editDesc.trim() || undefined,
      estimated_word_count: Number(editWordCount) || 0,
      status: editStatus,
    };
    const result = await updateOutline(editTarget.id, data);
    if (result) {
      setEditTarget(null);
      fetchOutlines(projectId);
    }
  };

  const handleDelete = async () => {
    if (deleteTarget === null) return;
    const ok = await deleteOutline(deleteTarget);
    if (ok) {
      setDeleteTarget(null);
      fetchOutlines(projectId);
    }
  };

  const handleConvert = async (outlineId: number) => {
    const result = await convertOutline(outlineId);
    if (result) {
      fetchOutlines(projectId);
    }
  };

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = sortedOutlines.findIndex((o) => o.id === active.id);
      const newIndex = sortedOutlines.findIndex((o) => o.id === over.id);
      const newOrder = arrayMove(sortedOutlines, oldIndex, newIndex);

      const reordered: OutlineReorderItem[] = newOrder.map((o, i) => ({
        id: o.id,
        order: i,
      }));
      const ok = await reorderOutlines(reordered);
      if (ok) fetchOutlines(projectId);
    },
    [sortedOutlines, reorderOutlines, fetchOutlines, projectId],
  );

  const handleAiGenerate = async () => {
    await generateOutline({ project_id: projectId });
    fetchOutlines(projectId);
  };

  const handleBatchGenerate = async () => {
    const count = Math.min(Math.max(Number(batchCount) || 3, 1), 10);
    for (let i = 0; i < count; i++) {
      const data: OutlineCreate = {
        title: `大纲条目 ${sortedOutlines.length + i + 1}`,
        description: '',
        estimated_word_count: 0,
      };
      await createOutline(projectId, data);
    }
    setBatchGenerateOpen(false);
    fetchOutlines(projectId);
  };

  return (
    <PageContainer>
      {/* Header */}
      <div className="mb-6">
        <BackButton to={`/project/${projectId}`} />
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">大纲管理</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {currentProject?.name || '项目'} 的故事大纲
              {totalEstimatedWords > 0 && (
                <span className="ml-2 font-medium text-foreground">
                  总预估字数：{totalEstimatedWords.toLocaleString()} 字
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleAiGenerate} disabled={generating}>
              <Sparkles className="mr-1 h-4 w-4" />
              AI 生成大纲
            </Button>
            <Button variant="outline" onClick={() => setBatchGenerateOpen(true)}>
              <Layers className="mr-1 h-4 w-4" />
              批量添加
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-4 w-4" />
              添加大纲
            </Button>
          </div>
        </div>
      </div>

      <AiGeneratingIndicator visible={generating} message="AI 正在生成大纲..." />

      {/* Content */}
      {loading && outlines.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
                <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedOutlines.length === 0 ? (
        <EmptyState
          message="暂无大纲"
          description="使用 AI 自动生成故事大纲，或手动添加大纲条目"
          action={
            <Button onClick={handleAiGenerate} disabled={generating}>
              <Sparkles className="mr-1 h-4 w-4" />
              AI 生成大纲
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sortedOutlines.map((o) => o.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {sortedOutlines.map((outline, index) => (
                <SortableOutlineItem
                  key={outline.id}
                  outline={outline}
                  index={index}
                  onEdit={handleEditOpen}
                  onDelete={setDeleteTarget}
                  onConvert={handleConvert}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加大纲</DialogTitle>
            <DialogDescription>为你的故事添加新的大纲条目</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="outline-title">标题</Label>
              <Input
                id="outline-title"
                placeholder="大纲标题..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="outline-desc">描述</Label>
              <Textarea
                id="outline-desc"
                placeholder="大纲描述（可选）..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="outline-words">预估字数</Label>
                <Input
                  id="outline-words"
                  type="number"
                  placeholder="0"
                  value={newWordCount}
                  onChange={(e) => setNewWordCount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="outline-status">状态</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger id="outline-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">待处理</SelectItem>
                    <SelectItem value="active">进行中</SelectItem>
                    <SelectItem value="completed">已完成</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate} disabled={!newTitle.trim()}>
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑大纲</DialogTitle>
            <DialogDescription>修改大纲的标题、描述、状态和预估字数</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>标题</Label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>描述</Label>
              <Textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>预估字数</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={editWordCount}
                  onChange={(e) => setEditWordCount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>状态</Label>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">待处理</SelectItem>
                    <SelectItem value="active">进行中</SelectItem>
                    <SelectItem value="completed">已完成</SelectItem>
                    <SelectItem value="converted">已转化</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              取消
            </Button>
            <Button onClick={handleEditSave} disabled={!editTitle.trim()}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="确认删除"
        description="确定要删除这条大纲吗？此操作不可撤销。"
        confirmText="删除"
        variant="destructive"
        onConfirm={handleDelete}
      />

      {/* Batch Generate Dialog */}
      <Dialog open={batchGenerateOpen} onOpenChange={setBatchGenerateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>批量添加大纲</DialogTitle>
            <DialogDescription>快速添加多个空白大纲条目</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>添加数量</Label>
              <Input
                type="number"
                min="1"
                max="10"
                value={batchCount}
                onChange={(e) => setBatchCount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">最多一次添加 10 条</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchGenerateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleBatchGenerate}>
              <Plus className="mr-1 h-4 w-4" />
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
};

export default OutlinePage;
