import { Loader2, Sparkles, ShieldCheck, Maximize2, PenLine, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAiEdit } from '@/hooks/useAiEdit';
import { useQualityAnalysis } from '@/hooks/useQualityAnalysis';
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

  const handleAiAction = async (action: string) => {
    if (!content.trim()) return;
    const result = await aiEdit.execute({
      action,
      content,
      project_id: projectId,
    });
    if (result?.status === 'success' && result.content) {
      onApplyResult(result.content as string);
    }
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
    </ScrollArea>
  );
}
