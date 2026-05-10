import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Save,
  Sparkles,
  User,
  Loader2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { BackButton } from '@/components/shared/BackButton';
import { EmptyState } from '@/components/shared/EmptyState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { useCharacter } from '@/hooks/useCharacter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { ROLE_OPTIONS } from '@/constants';
import type { CharacterCreate, CharacterUpdate } from '@/types';

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-green-500', 'bg-amber-500',
  'bg-red-500', 'bg-purple-500', 'bg-cyan-500',
];

function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

export default function Characters() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || '0');

  const {
    loading,
    generating,
    getCharacters,
    fetchCharacters,
    createCharacter,
    updateCharacter,
    deleteCharacter,
    generateCharacter,
  } = useCharacter();

  const characters = getCharacters(projectId);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<CharacterUpdate>>({});
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiRole, setAiRole] = useState('protagonist');
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  // Create form state
  const [createForm, setCreateForm] = useState<CharacterCreate>({
    name: '',
    role: 'protagonist',
    background: '',
    motivation: '',
    speech_style: '',
  });

  useEffect(() => {
    fetchCharacters(projectId);
  }, [projectId]);

  const selectedChar = characters.find((c) => c.id === selectedId) || null;

  useEffect(() => {
    if (selectedChar) {
      setEditForm({
        name: selectedChar.name,
        role: selectedChar.role || undefined,
        background: selectedChar.background || undefined,
        motivation: selectedChar.motivation || undefined,
        speech_style: selectedChar.speech_style || undefined,
      });
    }
  }, [selectedChar]);

  const handleCreate = async () => {
    if (!createForm.name.trim()) return;
    const result = await createCharacter(projectId, createForm);
    if (result) {
      setCreateDialogOpen(false);
      setCreateForm({ name: '', role: 'protagonist', background: '', motivation: '', speech_style: '' });
      setSelectedId(result.id);
    }
  };

  const handleCreateDialogClose = (open: boolean) => {
    if (!open) {
      // Reset form when closing dialog
      setCreateForm({ name: '', role: 'protagonist', background: '', motivation: '', speech_style: '' });
    }
    setCreateDialogOpen(open);
  };

  const handleAiGenerate = async () => {
    const result = await generateCharacter({
      project_id: projectId,
      role: aiRole,
      story_context: '根据项目设定生成角色',
      genre: 'fantasy',
    });
    if (result) {
      setAiDialogOpen(false);
      await fetchCharacters(projectId);
    }
  };

  const handleSave = async () => {
    if (!selectedId || !editForm.name?.trim()) return;
    await updateCharacter(projectId, selectedId, editForm as CharacterUpdate);
    await fetchCharacters(projectId);
  };

  const handleDelete = async (charId: number) => {
    setDeleteTarget(charId);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const success = await deleteCharacter(projectId, deleteTarget);
    if (success) {
      if (selectedId === deleteTarget) setSelectedId(null);
      await fetchCharacters(projectId);
    }
    setDeleteTarget(null);
  };

  return (
    <PageContainer loading={loading && characters.length === 0}>
      <div className="mb-6">
        <BackButton to={`/project/${id}`} label="返回项目" />
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">角色管理</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              创建和管理小说中的角色设定
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-1 h-4 w-4" /> 新建角色
            </Button>
            <Button size="sm" onClick={() => setAiDialogOpen(true)} disabled={generating}>
              {generating ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
              AI 生成角色
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: Character List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                角色列表 ({characters.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {characters.length === 0 ? (
                <EmptyState
                  message="暂无角色"
                  description="点击「新建角色」或「AI 生成角色」开始"
                />
              ) : (
                <div className="space-y-2">
                  {characters.map((char) => (
                    <button
                      key={char.id}
                      onClick={() => setSelectedId(char.id)}
                      className={`flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors hover:bg-accent ${
                        selectedId === char.id ? 'border-primary bg-accent' : 'border-border'
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${getAvatarColor(char.name)}`}
                      >
                        <User className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">{char.name}</span>
                          <RoleBadge role={char.role} />
                        </div>
                        {char.background && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {char.background}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Detail/Edit */}
        <div className="lg:col-span-3">
          {selectedChar ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">编辑角色 - {selectedChar.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>角色名称</Label>
                    <Input
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>角色类型</Label>
                    <Select
                      value={editForm.role || ''}
                      onValueChange={(v) => setEditForm((f) => ({ ...f, role: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择角色类型" />
                      </SelectTrigger>
                      <SelectContent position="popper" className="z-[100]">
                        {ROLE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>背景故事</Label>
                  <Textarea
                    value={editForm.background || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, background: e.target.value }))}
                    rows={3}
                    placeholder="角色的背景故事..."
                  />
                </div>

                <div className="space-y-2">
                  <Label>动机</Label>
                  <Input
                    value={editForm.motivation || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, motivation: e.target.value }))}
                    placeholder="角色的核心动机..."
                  />
                </div>

                <div className="space-y-2">
                  <Label>说话风格</Label>
                  <Input
                    value={editForm.speech_style || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, speech_style: e.target.value }))}
                    placeholder="例如：冷静理性，偶有幽默"
                  />
                </div>

                <Separator />

                <div className="flex items-center gap-3">
                  <Button onClick={handleSave}>
                    <Save className="mr-1 h-4 w-4" /> 保存
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleDelete(selectedChar.id)}
                  >
                    <Trash2 className="mr-1 h-4 w-4" /> 删除
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              message="选择一个角色查看详情"
              description="从左侧列表中选择角色，或创建新角色"
              action={
                <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="mr-1 h-4 w-4" /> 新建角色
                </Button>
              }
            />
          )}
        </div>
      </div>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={handleCreateDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建角色</DialogTitle>
            <DialogDescription>创建一个新的角色</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>角色名称 *</Label>
              <Input
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="例如：林远"
              />
            </div>
            <div className="space-y-2">
              <Label>角色类型</Label>
              <Select
                value={createForm.role || ''}
                onValueChange={(v) => setCreateForm((f) => ({ ...f, role: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择角色类型" />
                </SelectTrigger>
                <SelectContent position="popper" className="z-[100]">
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>背景故事</Label>
              <Textarea
                value={createForm.background || ''}
                onChange={(e) => setCreateForm((f) => ({ ...f, background: e.target.value }))}
                rows={3}
                placeholder="角色的背景故事..."
              />
            </div>
            <div className="space-y-2">
              <Label>动机</Label>
              <Input
                value={createForm.motivation || ''}
                onChange={(e) => setCreateForm((f) => ({ ...f, motivation: e.target.value }))}
                placeholder="角色的核心动机..."
              />
            </div>
            <div className="space-y-2">
              <Label>说话风格</Label>
              <Input
                value={createForm.speech_style || ''}
                onChange={(e) => setCreateForm((f) => ({ ...f, speech_style: e.target.value }))}
                placeholder="例如：冷静理性"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => handleCreateDialogClose(false)}>
              取消
            </Button>
            <Button onClick={handleCreate} disabled={!createForm.name.trim()}>
              <Plus className="mr-1 h-4 w-4" /> 创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Generate Dialog */}
      <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>AI 生成角色</DialogTitle>
            <DialogDescription>选择角色类型，AI 将自动生成角色</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>角色类型</Label>
              <Select value={aiRole} onValueChange={setAiRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" className="z-[100]">
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAiDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAiGenerate} disabled={generating}>
              {generating ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-1 h-4 w-4" />
              )}
              {generating ? '生成中...' : '生成'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>确定要删除这个角色吗？此操作不可撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
