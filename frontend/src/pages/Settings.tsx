import React, { useState, useRef } from 'react';
import {
  Sun,
  Moon,
  Monitor,
  Keyboard,
  Bot,
  Settings2,
  PenLine,
  Database,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PageContainer } from '@/components/layout/PageContainer';
import { useUIStore } from '@/stores/uiStore';
import { projectAPI } from '@/api/projects';

const aiStyles = [
  { value: 'literary', label: '文学性强的小说风格' },
  { value: 'popular', label: '流行小说风格' },
  { value: 'concise', label: '简洁精炼风格' },
  { value: 'detailed', label: '细腻描写风格' },
];

interface ShortcutItem {
  id: string;
  keys: string;
  action: string;
}

const defaultShortcuts: ShortcutItem[] = [
  { id: 'save', keys: 'Ctrl + S', action: '保存当前章节' },
  { id: 'undo', keys: 'Ctrl + Z', action: '撤销' },
  { id: 'redo', keys: 'Ctrl + Shift + Z', action: '重做' },
  { id: 'bold', keys: 'Ctrl + B', action: '加粗' },
  { id: 'italic', keys: 'Ctrl + I', action: '斜体' },
  { id: 'aiContinue', keys: 'Ctrl + /', action: 'AI 续写' },
  { id: 'aiGenerate', keys: 'Ctrl + Enter', action: 'AI 生成内容' },
  { id: 'checkConsistency', keys: 'Ctrl + Shift + C', action: '检查一致性' },
];

const SettingsPage: React.FC = () => {
  const { theme, setTheme, autosaveInterval, setAutosaveInterval } = useUIStore();

  const [fontSize, setFontSize] = useState(16);
  const [defaultStyle, setDefaultStyle] = useState('literary');
  const [temperature, setTemperature] = useState(0.7);
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() => {
    const saved = localStorage.getItem('customShortcuts');
    return saved ? JSON.parse(saved) : defaultShortcuts;
  });
  const [editingShortcut, setEditingShortcut] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [restoreStatus, setRestoreStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [restoreMessage, setRestoreMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [projects, setProjects] = useState<any[]>([]);

  const themeOptions = [
    { value: 'light', label: '浅色', icon: Sun },
    { value: 'dark', label: '深色', icon: Moon },
    { value: 'system', label: '跟随系统', icon: Monitor },
  ] as const;

  // 加载项目列表
  React.useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await projectAPI.list();
        setProjects(data.items || []);
      } catch (e) {
        console.error('加载项目列表失败', e);
      }
    };
    loadProjects();
  }, []);

  // 导出单个项目备份
  const handleBackupProject = async (projectId: number) => {
    setBackupStatus('loading');
    try {
      const response = await fetch(`/api/v1/data/backup/project/${projectId}`, {
        headers: { 'X-API-Key': 'novel-creator-api-key-2026' }
      });
      if (!response.ok) throw new Error('备份失败');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project_backup_${projectId}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      setBackupStatus('success');
      setTimeout(() => setBackupStatus('idle'), 3000);
    } catch (e) {
      setBackupStatus('error');
      setTimeout(() => setBackupStatus('idle'), 3000);
    }
  };

  // 导出所有项目备份
  const handleBackupAll = async () => {
    setBackupStatus('loading');
    try {
      const response = await fetch('/api/v1/data/backup/all', {
        headers: { 'X-API-Key': 'novel-creator-api-key-2026' }
      });
      if (!response.ok) throw new Error('备份失败');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `all_projects_backup_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      setBackupStatus('success');
      setTimeout(() => setBackupStatus('idle'), 3000);
    } catch (e) {
      setBackupStatus('error');
      setTimeout(() => setBackupStatus('idle'), 3000);
    }
  };

  // 从备份恢复
  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setRestoreStatus('loading');
    setRestoreMessage('');
    
    try {
      // 读取文件内容
      const text = await file.text();
      const backupData = JSON.parse(text);
      
      // 发送JSON数据
      const response = await fetch('/api/v1/data/restore', {
        method: 'POST',
        headers: { 
          'X-API-Key': 'novel-creator-api-key-2026',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(backupData)
      });
      
      const result = await response.json();
      
      if (!response.ok) throw new Error(result.detail || '恢复失败');
      
      setRestoreStatus('success');
      setRestoreMessage(`项目"${result.project_name}"恢复成功！恢复了 ${result.restored_items.characters} 个角色、${result.restored_items.chapters} 个章节。`);
      
      // 刷新项目列表
      const data = await projectAPI.list();
      setProjects(data.items || []);
      
      setTimeout(() => {
        setRestoreStatus('idle');
        setRestoreMessage('');
      }, 5000);
    } catch (e: any) {
      setRestoreStatus('error');
      setRestoreMessage(e.message || '恢复失败');
      setTimeout(() => {
        setRestoreStatus('idle');
        setRestoreMessage('');
      }, 5000);
    }
    
    // 清空文件输入
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 快捷键录制
  const handleKeyDown = (e: React.KeyboardEvent, shortcutId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    const keys: string[] = [];
    if (e.ctrlKey) keys.push('Ctrl');
    if (e.shiftKey) keys.push('Shift');
    if (e.altKey) keys.push('Alt');
    
    const key = e.key.toUpperCase();
    if (!['CONTROL', 'SHIFT', 'ALT', 'META'].includes(key)) {
      keys.push(key === ' ' ? 'Space' : key);
    }
    
    if (keys.length > 1) {
      const newShortcut = keys.join(' + ');
      setShortcuts(prev => {
        const updated = prev.map(s => 
          s.id === shortcutId ? { ...s, keys: newShortcut } : s
        );
        localStorage.setItem('customShortcuts', JSON.stringify(updated));
        return updated;
      });
      setEditingShortcut(null);
    }
  };

  // 重置快捷键
  const handleResetShortcuts = () => {
    setShortcuts(defaultShortcuts);
    localStorage.setItem('customShortcuts', JSON.stringify(defaultShortcuts));
  };

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">设置</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          自定义你的创作环境
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">
            <Settings2 className="mr-1 h-4 w-4" />
            通用
          </TabsTrigger>
          <TabsTrigger value="editor">
            <PenLine className="mr-1 h-4 w-4" />
            编辑器
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Bot className="mr-1 h-4 w-4" />
            AI 配置
          </TabsTrigger>
          <TabsTrigger value="shortcuts">
            <Keyboard className="mr-1 h-4 w-4" />
            快捷键
          </TabsTrigger>
          <TabsTrigger value="data">
            <Database className="mr-1 h-4 w-4" />
            数据管理
          </TabsTrigger>
        </TabsList>

        {/* General */}
        <TabsContent value="general">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">外观主题</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  {themeOptions.map((opt) => (
                    <Button
                      key={opt.value}
                      variant={theme === opt.value ? 'default' : 'outline'}
                      className="flex-1"
                      onClick={() => setTheme(opt.value)}
                    >
                      <opt.icon className="mr-2 h-4 w-4" />
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">语言</CardTitle>
              </CardHeader>
              <CardContent>
                <Select defaultValue="zh-CN">
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="zh-CN">简体中文</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-2 text-xs text-muted-foreground">
                  当前仅支持中文界面，英文支持正在开发中
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Editor */}
        <TabsContent value="editor">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">自动保存</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>自动保存间隔</Label>
                  <span className="text-sm font-medium">
                    {autosaveInterval / 1000} 秒
                  </span>
                </div>
                <Slider
                  min={2000}
                  max={30000}
                  step={1000}
                  value={[autosaveInterval]}
                  onValueChange={([v]) => setAutosaveInterval(v)}
                />
                <p className="text-xs text-muted-foreground">
                  编辑器将在此间隔后自动保存更改（2s - 30s）
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">字体大小</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>编辑器字体大小</Label>
                  <span className="text-sm font-medium">{fontSize}px</span>
                </div>
                <Slider
                  min={12}
                  max={24}
                  step={1}
                  value={[fontSize]}
                  onValueChange={([v]) => setFontSize(v)}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* AI Config */}
        <TabsContent value="ai">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">默认生成风格</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={defaultStyle} onValueChange={setDefaultStyle}>
                  <SelectTrigger className="w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {aiStyles.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">AI 温度</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Temperature</Label>
                  <span className="text-sm font-medium">
                    {temperature.toFixed(1)}
                  </span>
                </div>
                <Slider
                  min={0}
                  max={1}
                  step={0.1}
                  value={[temperature]}
                  onValueChange={([v]) => setTemperature(v)}
                />
                <p className="text-xs text-muted-foreground">
                  较低的温度生成更确定的内容，较高的温度生成更多样的内容
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">模型信息</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">模型</span>
                    <span>Minimax API</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">版本</span>
                    <span>v1</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Shortcuts */}
        <TabsContent value="shortcuts">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                点击快捷键可自定义，按新的组合键完成修改
              </p>
              <Button variant="outline" size="sm" onClick={handleResetShortcuts}>
                重置为默认
              </Button>
            </div>
            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {shortcuts.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between px-6 py-3"
                    >
                      <span className="text-sm">{s.action}</span>
                      {editingShortcut === s.id ? (
                        <div
                          className="rounded border-2 border-primary bg-muted px-3 py-1 font-mono text-xs cursor-pointer"
                          onKeyDown={(e) => handleKeyDown(e, s.id)}
                          tabIndex={0}
                          autoFocus
                        >
                          按下新快捷键...
                        </div>
                      ) : (
                        <kbd
                          className="rounded border bg-muted px-2 py-0.5 font-mono text-xs cursor-pointer hover:bg-accent transition-colors"
                          onClick={() => setEditingShortcut(s.id)}
                          title="点击修改"
                        >
                          {s.keys}
                        </kbd>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Data Management */}
        <TabsContent value="data">
          <div className="space-y-6">
            {/* 备份 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  导出备份
                </CardTitle>
                <CardDescription>
                  将项目数据导出为JSON文件，用于备份或迁移
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 状态提示 */}
                {backupStatus === 'loading' && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                    正在导出...
                  </div>
                )}
                {backupStatus === 'success' && (
                  <div className="flex items-center gap-2 text-sm text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    导出成功！
                  </div>
                )}
                {backupStatus === 'error' && (
                  <div className="flex items-center gap-2 text-sm text-red-600">
                    <AlertCircle className="h-4 w-4" />
                    导出失败，请重试
                  </div>
                )}
                
                {/* 导出所有项目 */}
                <Button onClick={handleBackupAll} disabled={backupStatus === 'loading'}>
                  <Download className="mr-2 h-4 w-4" />
                  导出所有项目
                </Button>
                
                {/* 导出单个项目 */}
                <div className="space-y-2">
                  <Label>或导出单个项目</Label>
                  <div className="flex flex-wrap gap-2">
                    {projects.slice(0, 5).map((p) => (
                      <Button
                        key={p.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handleBackupProject(p.id)}
                        disabled={backupStatus === 'loading'}
                      >
                        {p.name}
                      </Button>
                    ))}
                    {projects.length > 5 && (
                      <span className="text-sm text-muted-foreground self-center">
                        +{projects.length - 5} 更多
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 恢复 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  从备份恢复
                </CardTitle>
                <CardDescription>
                  上传JSON备份文件，将创建新项目并恢复所有数据
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 状态提示 */}
                {restoreStatus === 'loading' && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                    正在恢复...
                  </div>
                )}
                {restoreStatus === 'success' && (
                  <div className="flex items-start gap-2 text-sm text-green-600">
                    <CheckCircle2 className="h-4 w-4 mt-0.5" />
                    <span>{restoreMessage}</span>
                  </div>
                )}
                {restoreStatus === 'error' && (
                  <div className="flex items-start gap-2 text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 mt-0.5" />
                    <span>{restoreMessage}</span>
                  </div>
                )}
                
                <input
                  type="file"
                  accept=".json"
                  ref={fileInputRef}
                  onChange={handleRestoreBackup}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={restoreStatus === 'loading'}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  选择备份文件
                </Button>
                
                <p className="text-xs text-muted-foreground">
                  支持 .json 格式的备份文件。恢复时会创建新项目，不会覆盖现有数据。
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
};

export default SettingsPage;
