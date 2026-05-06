import React, { useState } from 'react';
import {
  Sun,
  Moon,
  Keyboard,
  Bot,
  Settings2,
  PenLine,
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageContainer } from '@/components/layout/PageContainer';
import { useUIStore } from '@/stores/uiStore';

const aiStyles = [
  { value: 'literary', label: '文学性强的小说风格' },
  { value: 'popular', label: '流行小说风格' },
  { value: 'concise', label: '简洁精炼风格' },
  { value: 'detailed', label: '细腻描写风格' },
];

const shortcuts = [
  { keys: 'Ctrl + S', action: '保存当前章节' },
  { keys: 'Ctrl + Z', action: '撤销' },
  { keys: 'Ctrl + Shift + Z', action: '重做' },
  { keys: 'Ctrl + B', action: '加粗' },
  { keys: 'Ctrl + I', action: '斜体' },
  { keys: 'Ctrl + /', action: 'AI 续写' },
  { keys: 'Ctrl + Enter', action: 'AI 生成内容' },
  { keys: 'Ctrl + Shift + C', action: '检查一致性' },
];

const SettingsPage: React.FC = () => {
  const { theme, toggleTheme, autosaveInterval, setAutosaveInterval } = useUIStore();

  const [fontSize, setFontSize] = useState(16);
  const [defaultStyle, setDefaultStyle] = useState('literary');
  const [temperature, setTemperature] = useState(0.7);

  const themeOptions = [
    { value: 'light', label: '浅色', icon: Sun },
    { value: 'dark', label: '深色', icon: Moon },
  ] as const;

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
                      onClick={toggleTheme}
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
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {shortcuts.map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center justify-between px-6 py-3"
                  >
                    <span className="text-sm">{s.action}</span>
                    <kbd className="rounded border bg-muted px-2 py-0.5 font-mono text-xs">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
};

export default SettingsPage;
