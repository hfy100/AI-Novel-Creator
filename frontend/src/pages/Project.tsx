import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  Globe,
  FileText,
  Zap,
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  PenLine,
  ListTree,
  Clock,
  Map,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { GenreBadge } from '@/components/shared/GenreBadge';
import { useProject } from '@/hooks/useProject';
import { useChapter } from '@/hooks/useChapter';
import { useAsyncTask } from '@/hooks/useAsyncTask';
import { contentAPI } from '@/api/content';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

interface FlowStep {
  label: string;
  path: string;
  icon: React.ReactNode;
}

const STEPS: FlowStep[] = [
  { label: '需求收集', path: 'collect', icon: <FileText className="h-4 w-4" /> },
  { label: '世界观设定', path: 'worldbuilding', icon: <Map className="h-4 w-4" /> },
  { label: '角色管理', path: 'characters', icon: <Users className="h-4 w-4" /> },
  { label: '故事时间线', path: 'timeline', icon: <Clock className="h-4 w-4" /> },
  { label: '大纲生成', path: 'outline', icon: <ListTree className="h-4 w-4" /> },
  { label: '开始写作', path: 'edit', icon: <PenLine className="h-4 w-4" /> },
  { label: '角色交互', path: 'interact', icon: <Globe className="h-4 w-4" /> },
];

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const projectId = parseInt(id || '0');

  const { loading: projectLoading, currentProject, fetchProject } = useProject();
  const { getChapters, fetchChapters } = useChapter();
  const { task, loading: taskLoading, startTask } = useAsyncTask();

  const [generatingOutline, setGeneratingOutline] = useState(false);
  const [genNovelDialogOpen, setGenNovelDialogOpen] = useState(false);

  useEffect(() => {
    fetchProject(projectId);
    fetchChapters(projectId);
  }, [projectId]);

  const chapters = getChapters(projectId);
  const safeChapters = Array.isArray(chapters) ? chapters : [];
  const project = currentProject;
  const loading = projectLoading && !project;

  const totalWords = safeChapters.reduce((sum, ch) => sum + (ch.word_count || 0), 0);
  const completionPct = safeChapters.length > 0
    ? Math.round((safeChapters.filter((ch) => ch.status === 'completed').length / safeChapters.length) * 100)
    : 0;

  const handleGenerateOutline = async () => {
    if (!id) return;
    setGeneratingOutline(true);
    try {
      await contentAPI.generateOutline({
        project_id: projectId,
        target_word_count: 10000,
        chapters_count: 5,
      });
      await fetchChapters(projectId);
    } catch (err) {
      console.error('大纲生成失败:', err);
    } finally {
      setGeneratingOutline(false);
    }
  };

  const handleGenerateNovel = async () => {
    if (!id) return;
    setGenNovelDialogOpen(false);
    try {
      const taskResp = await contentAPI.generateNovelAsync({
        project_id: projectId,
        target_word_count: 10000,
        chapters_count: 5,
        style: '文学性强的小说风格',
      });
      if (taskResp.task_id) {
        await startTask(taskResp.task_id);
        await Promise.all([fetchProject(projectId), fetchChapters(projectId)]);
      }
    } catch (err) {
      console.error('小说生成失败:', err);
    }
  };

  // Determine flow step completion
  const stepStatus = (stepIdx: number): 'done' | 'current' | 'pending' => {
    if (!project) return 'pending';
    if (stepIdx === 0) return project.initial_concept ? 'done' : 'current';
    if (stepIdx === 1) return project.world_setting && Object.keys(project.world_setting).length > 0 ? 'done' : 'pending';
    if (stepIdx === 2) return safeChapters.length > 0 || stepStatus(1) === 'done' ? 'done' : 'pending';
    if (stepIdx === 3) return stepStatus(2) === 'done' ? 'done' : 'pending';
    if (stepIdx === 4) return safeChapters.length > 0 ? 'done' : 'pending';
    if (stepIdx === 5) return safeChapters.some((c) => c.content) ? 'done' : 'pending';
    return 'pending';
  };

  if (loading) {
    return <PageContainer loading><div /></PageContainer>;
  }

  if (!project) {
    return <PageContainer empty emptyMessage="项目不存在" />;
  }

  return (
    <PageContainer>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <StatusBadge status={project.status} />
            <GenreBadge genre={project.genre} />
          </div>
          {project.description && (
            <p className="mt-1 text-sm text-muted-foreground">{project.description}</p>
          )}
        </div>
      </div>

      {/* Progress Bar for Async Generation */}
      {taskLoading && task && (
        <Card className="mb-6">
          <CardContent className="py-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {task.status === 'completed'
                  ? '生成完成'
                  : task.status === 'failed'
                    ? '生成失败'
                    : '正在生成小说...'}
              </span>
              <span className="font-medium">{task.progress || 0}%</span>
            </div>
            <Progress value={task.progress || 0} />
          </CardContent>
        </Card>
      )}

      {/* Stats Row */}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" /> 总字数
            </div>
            <p className="mt-1 text-2xl font-bold">{totalWords.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4" /> 章节数
            </div>
            <p className="mt-1 text-2xl font-bold">{safeChapters.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" /> 角色数
            </div>
            <p className="mt-1 text-2xl font-bold">-</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="h-4 w-4" /> 完成度
            </div>
            <p className="mt-1 text-2xl font-bold">{completionPct}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Chapter List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">章节列表</CardTitle>
            </CardHeader>
            <CardContent>
              {safeChapters.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  暂无章节，请先生成大纲或开始写作
                </div>
              ) : (
                <div className="space-y-1">
                  {safeChapters.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => navigate(`/project/${id}/edit`)}
                      className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors hover:bg-accent"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium">{ch.title}</span>
                        <p className="truncate text-xs text-muted-foreground">
                          {ch.word_count || 0} 字
                        </p>
                      </div>
                      <StatusBadge status={ch.status} />
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Creation Flow & Actions */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">创作流程</CardTitle>
              <CardDescription>按步骤推进创作</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {STEPS.map((step, idx) => {
                  const status = stepStatus(idx);
                  return (
                    <button
                      key={step.path}
                      onClick={() => navigate(`/project/${id}/${step.path}`)}
                      className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent"
                    >
                      {status === 'done' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                      ) : status === 'current' ? (
                        <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="text-sm">{step.label}</span>
                      <span className="ml-auto">{step.icon}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Separator />

          <Card>
            <CardContent className="space-y-3 pt-6">
              <Button
                className="w-full"
                variant="outline"
                onClick={handleGenerateOutline}
                disabled={generatingOutline}
              >
                {generatingOutline ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <ListTree className="mr-1 h-4 w-4" />
                )}
                {generatingOutline ? '生成中...' : 'AI 生成大纲'}
              </Button>
              <Button
                className="w-full"
                onClick={() => setGenNovelDialogOpen(true)}
                disabled={taskLoading}
              >
                {taskLoading ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="mr-1 h-4 w-4" />
                )}
                一键生成小说
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Generate Novel Confirm Dialog */}
      <Dialog open={genNovelDialogOpen} onOpenChange={setGenNovelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>一键生成小说</DialogTitle>
            <DialogDescription>AI 将根据当前项目设定自动生成完整小说</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>AI 将根据当前项目的世界观和角色设定，自动生成完整小说。</p>
            <p className="text-yellow-600 dark:text-yellow-400">
              注意：此过程可能需要5-15分钟，生成期间请勿关闭页面。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenNovelDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleGenerateNovel}>
              <Zap className="mr-1 h-4 w-4" /> 开始生成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
