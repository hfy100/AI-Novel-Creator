import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
  Pencil,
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { PageContainer } from '@/components/layout/PageContainer';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { AiGeneratingIndicator } from '@/components/shared/AiGeneratingIndicator';
import { BackButton } from '@/components/shared/BackButton';
import { useOutline } from '@/hooks/useOutline';
import { useProject } from '@/hooks/useProject';
import type { Outline, OutlineCreate, OutlineUpdate, OutlineReorderItem } from '@/types';

const statusLabels: Record<string, string> = {
  pending: '待处理',
  converted: '已转化',
  active: '进行中',
};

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

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newWordCount, setNewWordCount] = useState('');

  // Edit form state
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  useEffect(() => {
    if (projectId) {
      fetchProject(projectId);
      fetchOutlines(projectId);
    }
  }, [projectId, fetchProject, fetchOutlines]);

  const sortedOutlines = [...outlines].sort((a, b) => a.order - b.order);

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
  };

  const handleEditOpen = (outline: Outline) => {
    setEditTarget(outline);
    setEditTitle(outline.title);
    setEditDesc(outline.description || '');
  };

  const handleEditSave = async () => {
    if (!editTarget || !editTitle.trim()) return;
    const data: OutlineUpdate = {
      title: editTitle.trim(),
      description: editDesc.trim() || undefined,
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

  const handleMove = useCallback(
    async (index: number, direction: 'up' | 'down') => {
      const items = sortedOutlines;
      if (direction === 'up' && index === 0) return;
      if (direction === 'down' && index === items.length - 1) return;
      const swapIndex = direction === 'up' ? index - 1 : index + 1;
      const reordered: OutlineReorderItem[] = items.map((o, i) => {
        if (i === index) return { id: o.id, order: items[swapIndex].order };
        if (i === swapIndex) return { id: o.id, order: items[index].order };
        return { id: o.id, order: o.order };
      });
      const ok = await reorderOutlines(reordered);
      if (ok) fetchOutlines(projectId);
    },
    [sortedOutlines, reorderOutlines, fetchOutlines, projectId],
  );

  const handleAiGenerate = async () => {
    await generateOutline({ project_id: projectId });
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
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleAiGenerate} disabled={generating}>
              <Sparkles className="mr-1 h-4 w-4" />
              AI 生成大纲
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
        <div className="space-y-3">
          {sortedOutlines.map((outline, index) => (
            <Card key={outline.id} className="transition-shadow hover:shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  {/* Order indicator */}
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="flex flex-col">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5"
                        disabled={index === 0}
                        onClick={() => handleMove(index, 'up')}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5"
                        disabled={index === sortedOutlines.length - 1}
                        onClick={() => handleMove(index, 'down')}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{outline.title}</h3>
                      <Badge variant={outline.status === 'converted' ? 'default' : 'secondary'}>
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
                        onClick={() => handleConvert(outline.id)}
                        title="转为章节"
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditOpen(outline)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(outline.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加大纲</DialogTitle>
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
    </PageContainer>
  );
};

export default OutlinePage;
