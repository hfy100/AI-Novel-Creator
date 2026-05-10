import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, BookOpen, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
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
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { PageContainer } from '@/components/layout/PageContainer';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { GenreBadge } from '@/components/shared/GenreBadge';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useProject } from '@/hooks/useProject';
import { GENRE_OPTIONS, STATUS_MAP } from '@/constants';
import type { ProjectCreate } from '@/types';

const statusFilterOptions = Object.entries(STATUS_MAP).map(([value, { text }]) => ({
  value,
  label: text,
}));

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return d.toLocaleDateString('zh-CN');
}

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { projects, loading, fetchProjects, createProject, deleteProject } = useProject();

  const [searchText, setSearchText] = useState('');
  const [filterGenre, setFilterGenre] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGenre, setNewGenre] = useState('fantasy');

  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (
        searchText &&
        !p.name.toLowerCase().includes(searchText.toLowerCase()) &&
        !(p.theme || '').toLowerCase().includes(searchText.toLowerCase())
      ) {
        return false;
      }
      if (filterGenre && p.genre !== filterGenre) return false;
      if (filterStatus && p.status !== filterStatus) return false;
      return true;
    });
  }, [projects, searchText, filterGenre, filterStatus]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const data: ProjectCreate = { name: newName.trim(), genre: newGenre };
    const project = await createProject(data);
    if (project) {
      setCreateOpen(false);
      setNewName('');
      setNewGenre('fantasy');
      navigate(`/project/${project.id}`);
    }
  };

  const handleDelete = async () => {
    if (deleteTarget === null) return;
    await deleteProject(deleteTarget);
    setDeleteTarget(null);
  };

  return (
    <PageContainer>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">我的项目</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            管理你的 AI 小说创作项目
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1 h-4 w-4" />
          新建项目
        </Button>
      </div>

      {/* Search & Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="搜索项目名称或主题..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterGenre} onValueChange={(v) => setFilterGenre(v === '__all__' ? '' : v)}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="类型筛选" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部类型</SelectItem>
            {GENRE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === '__all__' ? '' : v)}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="状态筛选" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部状态</SelectItem>
            {statusFilterOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">
          {filteredProjects.length} / {projects.length} 个项目
        </span>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="mt-2 h-3 w-2/3" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-2 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          message={searchText || filterGenre || filterStatus ? '没有匹配的项目' : '创建你的第一部小说'}
          description={
            searchText || filterGenre || filterStatus
              ? '尝试调整筛选条件'
              : '点击下方按钮开始你的 AI 小说创作之旅'
          }
          action={
            !searchText && !filterGenre && !filterStatus ? (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1 h-4 w-4" />
                创建项目
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredProjects.map((project) => (
            <Card
              key={project.id}
              className="group cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => navigate(`/project/${project.id}`)}
            >
              <div className="flex h-28 items-center justify-center rounded-t-lg bg-gradient-to-br from-primary/80 to-primary/40">
                <BookOpen className="h-10 w-10 text-primary-foreground/80" />
              </div>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="line-clamp-1 text-base">{project.name}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(project.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
                <CardDescription className="flex flex-wrap items-center gap-1.5">
                  <GenreBadge genre={project.genre} />
                  <StatusBadge status={project.status} />
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-2 text-xs text-muted-foreground">
                {project.theme && <p className="line-clamp-1">主题: {project.theme}</p>}
                <p className="mt-1">更新于 {formatDate(project.updated_at)}</p>
              </CardContent>
              <CardFooter className="pb-4">
                <Progress value={project.status === 'completed' ? 100 : 35} className="h-1.5" />
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>创建新项目</DialogTitle>
            <DialogDescription>输入项目名称和类型，开始你的 AI 小说创作</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="project-name">项目名称</Label>
              <Input
                id="project-name"
                placeholder="输入小说名称..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
            </div>
            <div className="space-y-2">
              <Label>小说类型</Label>
              <Select value={newGenre} onValueChange={setNewGenre}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENRE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate} disabled={!newName.trim()}>
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="确认删除"
        description="确定要删除这个项目吗？此操作不可撤销。"
        confirmText="删除"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </PageContainer>
  );
};

export default Home;
