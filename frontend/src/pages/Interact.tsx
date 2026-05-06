import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Send,
  Copy,
  Save,
  User,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { BackButton } from '@/components/shared/BackButton';
import { EmptyState } from '@/components/shared/EmptyState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { useCharacter } from '@/hooks/useCharacter';
import { interactAPI } from '@/api/interact';
import { chapterAPI } from '@/api/chapters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

interface DialogueEntry {
  turn: number;
  character: string;
  dialogue: string;
  timestamp: string;
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-green-500', 'bg-amber-500',
  'bg-red-500', 'bg-purple-500', 'bg-cyan-500',
];

function CharacterAvatar({ name }: { name: string }) {
  const color = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  return (
    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${color}`}>
      <User className="h-4 w-4" />
    </div>
  );
}

export default function Interact() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const projectId = parseInt(id || '0');

  const { loading, getCharacters, fetchCharacters } = useCharacter();
  const characters = getCharacters(projectId);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [situation, setSituation] = useState('');
  const [dialogueHistory, setDialogueHistory] = useState<DialogueEntry[]>([]);
  const [generating, setGenerating] = useState(false);
  const [savingChapter, setSavingChapter] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCharacters(projectId);
  }, [projectId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [dialogueHistory]);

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
      const data = await interactAPI.characterDialogue({
        project_id: projectId,
        character_id: selectedIds[0],
        situation,
        other_character_ids: selectedIds.slice(1),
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

  return (
    <PageContainer loading={loading && characters.length === 0}>
      <div className="mb-6">
        <BackButton to={`/project/${id}`} label="返回项目" />
        <h1 className="mt-2 text-2xl font-bold">角色对话</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          让角色根据设定进行对话，推动剧情发展
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Scene Setup */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">选择角色</CardTitle>
              <CardDescription>选择参与对话的角色</CardDescription>
            </CardHeader>
            <CardContent>
              {characters.length === 0 ? (
                <EmptyState message="暂无角色" description="请先前往角色管理创建角色" />
              ) : (
                <div className="space-y-2">
                  {characters.map((char) => {
                    const isSelected = selectedIds.includes(char.id);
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
                          <span className="text-sm font-medium">{char.name}</span>
                          <RoleBadge role={char.role} />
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
              <CardTitle className="text-base">对话历史</CardTitle>
              {dialogueHistory.length > 0 && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    <Copy className="mr-1 h-3 w-3" />
                    {copied ? '已复制' : '复制对话'}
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

      {/* Save as Chapter Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>保存为章节</DialogTitle>
            <DialogDescription>将对话内容保存为新的章节</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            对话内容（共 {dialogueHistory.length} 条）将保存为一个新的章节。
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
