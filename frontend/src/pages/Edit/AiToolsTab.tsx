import { useState, useEffect } from 'react';
import {
  Loader2,
  Sparkles,
  ShieldCheck,
  Maximize2,
  PenLine,
  BarChart3,
  MessageSquare,
  Palette,
  Compass,
  Mic,
  Check,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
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
import { useAiEdit } from '@/hooks/useAiEdit';
import { useQualityAnalysis } from '@/hooks/useQualityAnalysis';
import { useCharacter } from '@/hooks/useCharacter';
import type { QualityMetrics } from '@/types';

interface AiToolsTabProps {
  content: string;
  projectId: number;
  onApplyResult: (content: string) => void;
}

const AI_ACTIONS = [
  { action: 'polish', label: '润色文笔', icon: Sparkles, description: '优化文字表达和文学性' },
  { action: 'check_consistency', label: '一致性检查', icon: ShieldCheck, description: '检查情节和人物一致性' },
  { action: 'expand', label: '扩展内容', icon: Maximize2, description: '丰富细节和描写' },
  { action: 'continue', label: 'AI 续写', icon: PenLine, description: '智能续写后续情节' },
  { action: 'generate_dialogue', label: '生成对话', icon: MessageSquare, description: '根据上下文生成角色对话' },
  { action: 'style_check', label: '风格检查', icon: Palette, description: '检查并修复写作风格' },
  { action: 'plot_suggest', label: '情节建议', icon: Compass, description: '提供情节发展方向' },
  { action: 'character_voice', label: '角色语气', icon: Mic, description: '以指定角色语气改写' },
] as const;

function QualityCard({ metrics, onClear }: { metrics: QualityMetrics; onClear: () => void }) {
  const scoreColor = metrics.quality_score >= 80
    ? 'text-green-500' : metrics.quality_score >= 60
    ? 'text-blue-500' : metrics.quality_score >= 40
    ? 'text-yellow-500' : 'text-red-500';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">质量评分</span>
        <Button variant="ghost" size="sm" onClick={onClear} className="h-6 text-xs">关闭</Button>
      </div>
      <div className="text-center">
        <span className={`text-3xl font-bold ${scoreColor}`}>{metrics.quality_score}</span>
        <span className="ml-1 text-sm text-muted-foreground">/100</span>
        <div className="mt-1">
          <Badge variant="secondary">{metrics.rating}</Badge>
        </div>
      </div>
      <Separator />
      <div className="space-y-1.5 text-xs text-muted-foreground">
        <div className="flex justify-between">
          <span>词汇丰富度(TTR)</span>
          <span className="text-foreground">{metrics.ttr}</span>
        </div>
        <div className="flex justify-between">
          <span>平均句长</span>
          <span className="text-foreground">{metrics.avg_sentence_length}字</span>
        </div>
        <div className="flex justify-between">
          <span>对话比例</span>
          <span className="text-foreground">{(metrics.dialogue_ratio * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between">
          <span>段落数</span>
          <span className="text-foreground">{metrics.paragraph_count}</span>
        </div>
      </div>
      {metrics.issues && metrics.issues.length > 0 && (
        <>
          <Separator />
          <div className="flex flex-wrap gap-1">
            {metrics.issues.map((issue, i) => (
              <Badge
                key={i}
                variant={issue.severity === 'warning' ? 'outline' : 'secondary'}
                className="text-xs"
              >
                {issue.type}
              </Badge>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function AiToolsTab({ content, projectId, onApplyResult }: AiToolsTabProps) {
  const aiEdit = useAiEdit();
  const quality = useQualityAnalysis();
  const { getCharacters, fetchCharacters } = useCharacter();

  const [customInstruction, setCustomInstruction] = useState('');
  const [characterName, setCharacterName] = useState('');

  // Preview diff dialog
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewResult, setPreviewResult] = useState('');
  const [previewAction, setPreviewAction] = useState('');

  const characters = getCharacters(projectId);

  // Fetch characters on mount
  useEffect(() => {
    if (projectId) fetchCharacters(projectId);
  }, [projectId, fetchCharacters]);

  const handleAiAction = async (action: string) => {
    if (!content.trim()) return;

    const requestData: {
      action: string;
      content: string;
      project_id: number;
      style?: string;
      character_name?: string;
      custom_instruction?: string;
    } = {
      action,
      content,
      project_id: projectId,
    };

    // Add character_name for character_voice action
    if (action === 'character_voice' && characterName) {
      requestData.character_name = characterName;
    }

    // Add custom instruction if provided
    if (customInstruction.trim()) {
      requestData.custom_instruction = customInstruction.trim();
    }

    const result = await aiEdit.execute(requestData);

    if (result?.status === 'success' && result.content) {
      const resultContent = result.content as string;

      // For check_consistency, style_check, and plot_suggest, show preview
      if (['check_consistency', 'style_check', 'plot_suggest'].includes(action)) {
        setPreviewResult(resultContent);
        setPreviewAction(action);
        setPreviewOpen(true);
      } else {
        // For other actions, show preview diff before applying
        setPreviewResult(resultContent);
        setPreviewAction(action);
        setPreviewOpen(true);
      }
    }
  };

  const handleApplyPreview = () => {
    onApplyResult(previewResult);
    setPreviewOpen(false);
    setPreviewResult('');
  };

  const handleRejectPreview = () => {
    setPreviewOpen(false);
    setPreviewResult('');
  };

  return (
    <ScrollArea className="h-full">
      <div className="space-y-3 p-3">
        {AI_ACTIONS.map(({ action, label, icon: Icon, description }) => (
          <div key={action} className="space-y-1">
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              disabled={aiEdit.loading || !content.trim()}
              onClick={() => handleAiAction(action)}
            >
              {aiEdit.loading && aiEdit.currentAction === action ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
              <span>{label}</span>
            </Button>
            <p className="px-1 text-xs text-muted-foreground">{description}</p>
          </div>
        ))}

        <Separator className="my-2" />

        {/* Character Voice Selector */}
        <div className="space-y-2">
          <Label className="text-xs">角色语气（用于"角色语气"功能）</Label>
          <Select value={characterName} onValueChange={setCharacterName}>
            <SelectTrigger>
              <SelectValue placeholder="选择角色..." />
            </SelectTrigger>
            <SelectContent>
              {characters.map((char) => (
                <SelectItem key={char.id} value={char.name}>
                  {char.name} ({char.role})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Custom Instruction */}
        <div className="space-y-2">
          <Label className="text-xs">自定义指令（可选）</Label>
          <Textarea
            value={customInstruction}
            onChange={(e) => setCustomInstruction(e.target.value)}
            placeholder="给AI额外的指令，例如：保持古风风格..."
            rows={2}
            className="text-xs"
          />
        </div>

        <Separator className="my-2" />

        <div className="space-y-1">
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={quality.loading || !content.trim()}
            onClick={() => quality.analyze(content)}
          >
            {quality.loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BarChart3 className="h-4 w-4" />
            )}
            <span>质量分析</span>
          </Button>
        </div>

        {quality.metrics && (
          <QualityCard metrics={quality.metrics} onClear={quality.clear} />
        )}

        {aiEdit.error && (
          <p className="text-xs text-destructive">{aiEdit.error}</p>
        )}
        {quality.error && (
          <p className="text-xs text-destructive">{quality.error}</p>
        )}
      </div>

      {/* Preview Diff Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>
              AI 结果预览
              {previewAction && (
                <Badge variant="secondary" className="ml-2">
                  {AI_ACTIONS.find((a) => a.action === previewAction)?.label || previewAction}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              查看AI生成的内容，确认后应用到编辑器
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] overflow-y-auto">
            <pre className="whitespace-pre-wrap rounded-md bg-muted p-4 text-sm">
              {previewResult}
            </pre>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleRejectPreview}>
              <X className="mr-1 h-4 w-4" />
              取消
            </Button>
            <Button onClick={handleApplyPreview}>
              <Check className="mr-1 h-4 w-4" />
              应用
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ScrollArea>
  );
}
