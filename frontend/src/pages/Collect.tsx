import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Sparkles, Save, Globe, Users } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { BackButton } from '@/components/shared/BackButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { worldbuildingAPI } from '@/api/worldbuilding';
import { characterGenAPI } from '@/api/characters';
import { projectAPI } from '@/api/projects';
import { GENRE_OPTIONS } from '@/constants';
import type { ProjectUpdate } from '@/types';

export default function Collect() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const projectId = parseInt(id || '0');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingWorld, setGeneratingWorld] = useState(false);
  const [generatingCharacter, setGeneratingCharacter] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [genre, setGenre] = useState('fantasy');
  const [theme, setTheme] = useState('');
  const [initialConcept, setInitialConcept] = useState('');
  const [description, setDescription] = useState('');

  // AI results
  const [worldSetting, setWorldSetting] = useState<Record<string, unknown> | null>(null);
  const [worldSettingText, setWorldSettingText] = useState('');

  // Messages
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  useEffect(() => {
    loadProjectData();
  }, [id]);

  const showMessage = (type: 'success' | 'error' | 'warning', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const loadProjectData = async () => {
    setLoading(true);
    try {
      const data = await projectAPI.get(projectId);
      setName(data.name || '');
      setGenre(data.genre || 'fantasy');
      setTheme(data.theme || '');
      setInitialConcept(data.initial_concept || '');
      setDescription(data.description || '');
      if (data.world_setting && typeof data.world_setting === 'object') {
        setWorldSetting(data.world_setting);
        setWorldSettingText(JSON.stringify(data.world_setting, null, 2));
      }
    } catch {
      showMessage('error', '加载项目数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showMessage('warning', '请输入项目名称');
      return;
    }
    setSaving(true);
    try {
      const updateData: ProjectUpdate = {
        name,
        genre,
        theme,
        initial_concept: initialConcept,
        description,
        world_setting: worldSetting || undefined,
      };
      await projectAPI.update(projectId, updateData);
      showMessage('success', '保存成功');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '保存失败';
      showMessage('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateWorld = async () => {
    if (!initialConcept.trim()) {
      showMessage('warning', '请先输入故事概念');
      return;
    }
    setGeneratingWorld(true);
    try {
      const data = await worldbuildingAPI.generate({
        project_id: projectId,
        concept: initialConcept,
        genre,
        themes: theme ? [theme] : [],
      });

      if (data.status === 'success' && data.world_setting) {
        const ws = data.world_setting as Record<string, unknown>;
        setWorldSetting(ws);
        setWorldSettingText(JSON.stringify(ws, null, 2));
        showMessage('success', '世界观生成成功');
      } else {
        showMessage('error', '世界观生成未返回有效结果');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '世界观生成失败';
      showMessage('error', msg);
    } finally {
      setGeneratingWorld(false);
    }
  };

  const handleGenerateCharacter = async () => {
    if (!description.trim()) {
      showMessage('warning', '请先输入故事背景');
      return;
    }
    setGeneratingCharacter(true);
    try {
      const data = await characterGenAPI.generate({
        project_id: projectId,
        role: 'protagonist',
        story_context: description,
        genre,
      });
      if (data.status === 'success') {
        showMessage('success', '角色生成成功，请前往角色管理查看');
      } else {
        showMessage('error', '角色生成未返回有效结果');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '角色生成失败';
      showMessage('error', msg);
    } finally {
      setGeneratingCharacter(false);
    }
  };

  const handleWorldSettingChange = (value: string) => {
    setWorldSettingText(value);
    try {
      const parsed = JSON.parse(value);
      setWorldSetting(parsed);
    } catch {
      setWorldSetting(null);
    }
  };

  if (loading) {
    return (
      <PageContainer loading>
        <div />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      {/* Message Toast */}
      {message && (
        <div
          className={`mb-4 rounded-md px-4 py-2 text-sm ${
            message.type === 'success'
              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
              : message.type === 'error'
                ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <BackButton to={`/project/${id}`} label="返回项目" />
          <h1 className="mt-2 text-2xl font-bold">需求收集</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            收集小说创作的基础信息和设定
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Form */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">基础信息</CardTitle>
              <CardDescription>填写小说的基本设定</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">项目名称</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="输入项目名称"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="genre">小说类型</Label>
                <Select value={genre} onValueChange={setGenre}>
                  <SelectTrigger id="genre">
                    <SelectValue placeholder="选择类型" />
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

              <div className="space-y-2">
                <Label htmlFor="theme">主题</Label>
                <Input
                  id="theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="例如：冒险、成长、复仇"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="concept">故事概念</Label>
                <Textarea
                  id="concept"
                  value={initialConcept}
                  onChange={(e) => setInitialConcept(e.target.value)}
                  rows={4}
                  placeholder="描述你的故事核心概念..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">故事背景</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="描述故事发生的背景环境..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: AI Results */}
        <div className="space-y-6">
          {/* World Building */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-lg">世界观设定</CardTitle>
                <CardDescription>AI 根据故事概念生成完整世界观</CardDescription>
              </div>
              <Button
                onClick={handleGenerateWorld}
                disabled={generatingWorld}
                size="sm"
              >
                <Globe className="mr-1 h-4 w-4" />
                {generatingWorld ? '生成中...' : 'AI 生成世界观'}
              </Button>
            </CardHeader>
            <CardContent>
              {generatingWorld ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : worldSetting ? (
                <div className="space-y-3">
                  {Object.entries(worldSetting).map(([key, value]) => (
                    <div key={key}>
                      <Label className="text-xs font-semibold uppercase text-muted-foreground">
                        {key}
                      </Label>
                      <p className="mt-1 text-sm">
                        {typeof value === 'string'
                          ? value
                          : JSON.stringify(value, null, 2)}
                      </p>
                    </div>
                  ))}
                  <Separator className="my-3" />
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">编辑 (JSON)</Label>
                    <Textarea
                      value={worldSettingText}
                      onChange={(e) => handleWorldSettingChange(e.target.value)}
                      rows={6}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  点击"AI 生成世界观"按钮，系统将根据故事概念生成完整的世界观设定。
                </p>
              )}
            </CardContent>
          </Card>

          {/* Character Generation */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-lg">AI 角色生成</CardTitle>
                <CardDescription>根据故事背景自动生成角色</CardDescription>
              </div>
              <Button
                onClick={handleGenerateCharacter}
                disabled={generatingCharacter}
                size="sm"
                variant="outline"
              >
                <Users className="mr-1 h-4 w-4" />
                {generatingCharacter ? '生成中...' : 'AI 生成角色'}
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                点击按钮将根据故事背景自动生成主角，并在角色管理页面中查看和编辑。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={handleSave} disabled={saving} size="lg">
          <Save className="mr-1 h-4 w-4" />
          {saving ? '保存中...' : '保存设定'}
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => navigate(`/project/${id}`)}
        >
          取消
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => navigate(`/project/${id}/characters`)}
        >
          <Sparkles className="mr-1 h-4 w-4" />
          前往角色管理
        </Button>
      </div>
    </PageContainer>
  );
}
