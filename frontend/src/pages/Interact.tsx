import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Send,
  Copy,
  Save,
  User,
  Loader2,
  MessageSquare,
  Undo2,
  Trash2,
  Theater,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { BackButton } from '@/components/shared/BackButton';
import { EmptyState } from '@/components/shared/EmptyState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { useCharacter } from '@/hooks/useCharacter';
import { useProject } from '@/hooks/useProject';
import { interactAPI } from '@/api/interact';
import { chapterAPI } from '@/api/chapters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

// ============================================================
// Types
// ============================================================

interface DialogueEntry {
  turn: number;
  character: string;
  dialogue: string;
  timestamp: string;
}

interface RoleplayScene {
  scene: string;
  characters: string[];
  timestamp: string;
}

type InteractMode = 'dialogue' | 'roleplay';

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-green-500', 'bg-amber-500',
  'bg-red-500', 'bg-purple-500', 'bg-cyan-500',
];

const SCENE_PRESETS = [
  '初次相遇',
  '告别场景',
  '战斗对决',
  '意外发现',
  '秘密揭露',
  '和解时刻',
  '庆祝宴会',
  '危机降临',
  '密谋策划',
  '回忆往事',
];

// ============================================================
// Character Avatar
// ============================================================

function CharacterAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const color = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  const sizeClass = size === 'sm' ? 'h-6 w-6' : 'h-8 w-8';
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
  return (
    <div className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full text-white ${color}`}>
      <User className={iconSize} />
    </div>
  );
}

// ============================================================
// Main Component
// ============================================================

export default function Interact() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const projectId = parseInt(id || '0');

  const { loading, getCharacters, fetchCharacters } = useCharacter();
  const { currentProject, fetchProject } = useProject();
  const characters = getCharacters(projectId);

  // Mode
  const [mode, setMode] = useState<InteractMode>('dialogue');

  // Dialogue mode state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [situation, setSituation] = useState('');
  const [dialogueHistory, setDialogueHistory] = useState<DialogueEntry[]>([]);
  const [generating, setGenerating] = useState(false);
  const [savingChapter, setSavingChapter] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Roleplay mode state
  const [rpCharIds, setRpCharIds] = useState<number[]>([]);
  const [scenario, setScenario] = useState('');
  const [direction, setDirection] = useState('');
  const [rpScenes, setRpScenes] = useState<RoleplayScene[]>([]);
  const [rpGenerating, setRpGenerating] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCharacters(projectId);
    fetchProject(projectId);
  }, [projectId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [dialogueHistory, rpScenes]);

  // Auto-rotate speaking character index
  const currentSpeakerIndex = useMemo(() => {
    return dialogueHistory.length % selectedIds.length;
  }, [dialogueHistory, selectedIds]);

  const currentSpeakerId = selectedIds.length > 0 ? selectedIds[currentSpeakerIndex] : null;

  // Get world setting as string
  const worldSettingStr = useMemo(() => {
    if (!currentProject?.world_setting) return undefined;
    const ws = currentProject.world_setting;
    if (typeof ws === 'string') return ws;
    return JSON.stringify(ws);
  }, [currentProject]);

  // Dialogue word count
  const dialogueWordCount = useMemo(() => {
    return dialogueHistory.reduce((sum, e) => sum + e.dialogue.length, 0);
  }, [dialogueHistory]);

  // ============================================================
  // Dialogue Mode Handlers
  // ============================================================

  const toggleCharacter = (charId: number) => {
    setSelectedIds((prev) =>
      prev.includes(charId)
        ? prev.filter((c) => c !== charId)
        : [...prev, charId]
    );
  };

  const handleGenerate = async () => {
    if (selectedIds.length === 0) return;
    if (!situation.trim()) return;

    setGenerating(true);
    try {
      const historyForApi = dialogueHistory.map((e) => ({
        character: e.character,
        dialogue: e.dialogue,
      }));

      const data = await interactAPI.characterDialogue({
        project_id: projectId,
        character_id: currentSpeakerId || selectedIds[0],
        situation,
        other_character_ids: selectedIds.filter((cid) => cid !== (currentSpeakerId || selectedIds[0])),
        dialogue_history: historyForApi,
        world_setting: worldSettingStr,
      });

      if (data.status === 'success' && data.dialogue) {
        const newEntry: DialogueEntry = {
          turn: dialogueHistory.length + 1,
          character: data.character_name as string,
          dialogue: data.dialogue as string,
          timestamp: new Date().toISOString(),
        };
        setDialogueHistory((prev) => [...prev, newEntry]);
      }
    } catch (err) {
      console.error('对话生成失败:', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleContinue = () => {
    handleGenerate();
  };

  const handleUndoLast = () => {
    setDialogueHistory((prev) => prev.slice(0, -1));
  };

  const handleClearHistory = () => {
    setDialogueHistory([]);
  };

  const handleCopy = () => {
    const text = dialogueHistory
      .map((entry) => `${entry.character}：\n${entry.dialogue}`)
      .join('\n\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleSaveAsChapter = async () => {
    setSavingChapter(true);
    try {
      const content = dialogueHistory
        .map((entry) => `${entry.character}：\n${entry.dialogue}`)
        .join('\n\n');
      await chapterAPI.create({
        project_id: projectId,
        title: `角色对话 - ${new Date().toLocaleDateString()}`,
        content,
      });
      setSaveDialogOpen(false);
      navigate(`/project/${id}/edit`);
    } catch (err) {
      console.error('保存失败:', err);
    } finally {
      setSavingChapter(false);
    }
  };

  // ============================================================
  // Roleplay Mode Handlers
  // ============================================================

  const toggleRpChar = (charId: number) => {
    setRpCharIds((prev) =>
      prev.includes(charId)
        ? prev.filter((c) => c !== charId)
        : prev.length < 4 ? [...prev, charId] : prev
    );
  };

  const handleRoleplayGenerate = async () => {
    if (rpCharIds.length < 2) return;
    if (!scenario.trim()) return;

    setRpGenerating(true);
    try {
      const historyForApi = rpScenes.map((s) => ({ content: s.scene }));

      const data = await interactAPI.roleplayScene({
        project_id: projectId,
        character_ids: rpCharIds,
        scenario,
        direction: direction.trim(),
        history: historyForApi,
      });

      if (data.status === 'success' && data.scene) {
        const newScene: RoleplayScene = {
          scene: data.scene,
          characters: data.characters,
          timestamp: new Date().toISOString(),
        };
        setRpScenes((prev) => [...prev, newScene]);
      }
    } catch (err) {
      console.error('演绎场景生成失败:', err);
    } finally {
      setRpGenerating(false);
    }
  };

  // ============================================================
  // Character personality hint
  // ============================================================

  const getCharPersonality = (charId: number): string => {
    const char = characters.find((c) => c.id === charId);
    if (!char?.personality) return '';
    const traits = char.personality.traits;
    if (Array.isArray(traits) && traits.length > 0) {
      return traits.join(', ');
    }
    return '';
  };

  // ============================================================
  // Render
  // ============================================================

  return (
    <PageContainer loading={loading && characters.length === 0}>
      <div className="mb-6">
        <BackButton to={`/project/${id}`} label="返回项目" />
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">角色交互</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              让角色根据设定进行对话，推动剧情发展
            </p>
          </div>
          {/* Mode Toggle */}
          <div className="flex gap-1 rounded-lg border p-1">
            <Button
              variant={mode === 'dialogue' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setMode('dialogue')}
            >
              <MessageCircle className="mr-1 h-4 w-4" />
              对话模式
            </Button>
            <Button
              variant={mode === 'roleplay' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setMode('roleplay')}
            >
              <Theater className="mr-1 h-4 w-4" />
              演绎模式
            </Button>
          </div>
        </div>
      </div>

      {mode === 'dialogue' ? (
        /* ============================================================
           Dialogue Mode
           ============================================================ */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Scene Setup */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">选择角色</CardTitle>
                <CardDescription>选择参与对话的角色（自动轮换发言）</CardDescription>
              </CardHeader>
              <CardContent>
                {characters.length === 0 ? (
                  <EmptyState message="暂无角色" description="请先前往角色管理创建角色" />
                ) : (
                  <div className="space-y-2">
                    {characters.map((char) => {
                      const isSelected = selectedIds.includes(char.id);
                      const personality = getCharPersonality(char.id);
                      return (
                        <button
                          key={char.id}
                          onClick={() => toggleCharacter(char.id)}
                          className={`flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors ${
                            isSelected
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:bg-accent'
                          }`}
                        >
                          <CharacterAvatar name={char.name} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-medium">{char.name}</span>
                              <RoleBadge role={char.role} />
                              {isSelected && currentSpeakerId === char.id && (
                                <Badge variant="default" className="text-xs">
                                  当前
                                </Badge>
                              )}
                            </div>
                            {personality && (
                              <p className="truncate text-xs text-muted-foreground">
                                {personality}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">场景设置</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>场景描述</Label>
                  <Textarea
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    rows={4}
                    placeholder="例如：主角第一次来到魔法学院门口..."
                  />
                </div>
                {/* Scene Presets */}
                <div className="space-y-2">
                  <Label>快速场景</Label>
                  <div className="flex flex-wrap gap-1">
                    {SCENE_PRESETS.map((preset) => (
                      <Badge
                        key={preset}
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => setSituation(preset)}
                      >
                        {preset}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={handleGenerate}
                  disabled={generating || selectedIds.length === 0 || !situation.trim()}
                >
                  {generating ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1 h-4 w-4" />
                  )}
                  {generating ? '生成中...' : '生成对话'}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right: Dialogue History */}
          <div className="lg:col-span-2">
            <Card className="flex h-[calc(100vh-260px)] flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base">对话历史</CardTitle>
                  {dialogueHistory.length > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {dialogueWordCount} 字
                    </Badge>
                  )}
                </div>
                {dialogueHistory.length > 0 && (
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={handleUndoLast} title="撤销上一条">
                      <Undo2 className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={handleClearHistory} title="清空历史">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCopy}>
                      <Copy className="mr-1 h-3 w-3" />
                      {copied ? '已复制' : '复制'}
                    </Button>
                    <Button size="sm" onClick={() => setSaveDialogOpen(true)}>
                      <Save className="mr-1 h-3 w-3" /> 保存为章节
                    </Button>
                  </div>
                )}
              </CardHeader>
              <Separator />
              <CardContent className="flex-1 overflow-hidden p-0">
                {dialogueHistory.length === 0 ? (
                  <div className="flex h-full items-center justify-center">
                    <EmptyState
                      message="还没有对话记录"
                      description="选择角色并设置情境，开始对话"
                      action={
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MessageSquare className="h-3 w-3" /> 已选 {selectedIds.length} 个角色
                        </div>
                      }
                    />
                  </div>
                ) : (
                  <ScrollArea className="h-full">
                    <div className="space-y-4 p-4">
                      {dialogueHistory.map((entry, idx) => {
                        const charObj = characters.find((c) => c.name === entry.character);
                        const isLeft = idx % 2 === 0;
                        return (
                          <div
                            key={idx}
                            className={`flex gap-3 ${isLeft ? '' : 'flex-row-reverse'}`}
                          >
                            <div className="shrink-0 pt-1">
                              <CharacterAvatar name={entry.character} />
                            </div>
                            <div className={`max-w-[75%] space-y-1 ${isLeft ? '' : 'text-right'}`}>
                              <div className={`flex items-center gap-2 text-xs ${isLeft ? '' : 'justify-end'}`}>
                                <span className="font-medium">{entry.character}</span>
                                <span className="text-muted-foreground">第{entry.turn}轮</span>
                                {charObj && (
                                  <RoleBadge role={charObj.role} />
                                )}
                              </div>
                              <div
                                className={`inline-block rounded-lg px-3 py-2 text-sm ${
                                  isLeft
                                    ? 'bg-muted'
                                    : 'bg-primary text-primary-foreground'
                                }`}
                              >
                                {entry.dialogue}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
              {dialogueHistory.length > 0 && (
                <div className="border-t p-3">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleContinue}
                    disabled={generating}
                  >
                    {generating ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="mr-1 h-4 w-4" />
                    )}
                    继续对话
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : (
        /* ============================================================
           Roleplay Mode
           ============================================================ */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Setup */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">选择角色 (2-4)</CardTitle>
                <CardDescription>选择参与演绎的角色</CardDescription>
              </CardHeader>
              <CardContent>
                {characters.length === 0 ? (
                  <EmptyState message="暂无角色" description="请先前往角色管理创建角色" />
                ) : (
                  <div className="space-y-2">
                    {characters.map((char) => {
                      const isSelected = rpCharIds.includes(char.id);
                      const personality = getCharPersonality(char.id);
                      return (
                        <button
                          key={char.id}
                          onClick={() => toggleRpChar(char.id)}
                          className={`flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors ${
                            isSelected
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:bg-accent'
                          }`}
                        >
                          <CharacterAvatar name={char.name} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-medium">{char.name}</span>
                              <RoleBadge role={char.role} />
                            </div>
                            {personality && (
                              <p className="truncate text-xs text-muted-foreground">
                                {personality}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">场景与导演</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>场景设定</Label>
                  <Textarea
                    value={scenario}
                    onChange={(e) => setScenario(e.target.value)}
                    rows={3}
                    placeholder="设定一个场景或冲突..."
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {SCENE_PRESETS.map((preset) => (
                    <Badge
                      key={preset}
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => setScenario(preset)}
                    >
                      {preset}
                    </Badge>
                  ))}
                </div>
                <div className="space-y-2">
                  <Label>导演指示（可选）</Label>
                  <Textarea
                    value={direction}
                    onChange={(e) => setDirection(e.target.value)}
                    rows={2}
                    placeholder="给AI导演指示，例如：让冲突升级..."
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleRoleplayGenerate}
                  disabled={rpGenerating || rpCharIds.length < 2 || !scenario.trim()}
                >
                  {rpGenerating ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-1 h-4 w-4" />
                  )}
                  {rpGenerating ? '生成中...' : '生成演绎场景'}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right: Scene History */}
          <div className="lg:col-span-2">
            <Card className="flex h-[calc(100vh-260px)] flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">演绎场景</CardTitle>
                {rpScenes.length > 0 && (
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRpScenes([])}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </CardHeader>
              <Separator />
              <CardContent className="flex-1 overflow-hidden p-0">
                {rpScenes.length === 0 ? (
                  <div className="flex h-full items-center justify-center">
                    <EmptyState
                      message="还没有演绎场景"
                      description="选择2-4个角色并设定场景，开始演绎"
                      action={
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Theater className="h-3 w-3" /> 已选 {rpCharIds.length} 个角色
                        </div>
                      }
                    />
                  </div>
                ) : (
                  <ScrollArea className="h-full">
                    <div className="space-y-4 p-4">
                      {rpScenes.map((scene, idx) => (
                        <Card key={idx}>
                          <CardContent className="p-4">
                            <div className="mb-2 flex items-center gap-2">
                              <Badge variant="secondary">场景 {idx + 1}</Badge>
                              {scene.characters.map((char) => (
                                <Badge key={char} variant="outline" className="text-xs">
                                  {char}
                                </Badge>
                              ))}
                            </div>
                            <div className="whitespace-pre-wrap text-sm leading-relaxed">
                              {scene.scene}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
              {rpScenes.length > 0 && (
                <div className="border-t p-3">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleRoleplayGenerate}
                    disabled={rpGenerating}
                  >
                    {rpGenerating ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="mr-1 h-4 w-4" />
                    )}
                    继续演绎
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Save as Chapter Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>保存为章节</DialogTitle>
            <DialogDescription>将对话内容保存为新的章节</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            对话内容（共 {dialogueHistory.length} 条，{dialogueWordCount} 字）将保存为一个新的章节。
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveAsChapter} disabled={savingChapter}>
              {savingChapter ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
              {savingChapter ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
