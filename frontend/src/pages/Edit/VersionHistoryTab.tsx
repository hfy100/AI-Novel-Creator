import { Loader2, RotateCcw, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useVersionHistory } from '@/hooks/useVersionHistory';
import { chapterAPI } from '@/api/chapters';
import { useState, useEffect, useCallback } from 'react';

interface VersionHistoryTabProps {
  chapterId: number | null;
  onRestore: (content: string) => void;
}

export function VersionHistoryTab({ chapterId, onRestore }: VersionHistoryTabProps) {
  const { versions, loading, fetchVersions, restoreVersion } = useVersionHistory();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (chapterId) {
      fetchVersions(chapterId);
    }
  }, [chapterId, fetchVersions]);

  const handleRestoreClick = useCallback((versionId: number) => {
    setSelectedVersionId(versionId);
    setConfirmOpen(true);
  }, []);

  const handleConfirmRestore = useCallback(async () => {
    if (!chapterId || !selectedVersionId) return;
    setRestoring(true);
    try {
      await restoreVersion(chapterId, selectedVersionId);
      const ch = await chapterAPI.get(chapterId);
      if (ch.content) {
        onRestore(ch.content);
      }
      fetchVersions(chapterId);
    } catch {
      // error handled by hook
    } finally {
      setRestoring(false);
      setConfirmOpen(false);
      setSelectedVersionId(null);
    }
  }, [chapterId, selectedVersionId, restoreVersion, onRestore, fetchVersions]);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '未知时间';
    return new Date(dateStr).toLocaleString('zh-CN');
  };

  if (!chapterId) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        请先选择一个章节
      </div>
    );
  }

  return (
    <>
      <ScrollArea className="h-full">
        {loading && versions.length === 0 ? (
          <div className="flex items-center justify-center p-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : versions.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            暂无历史版本，保存章节后将自动创建版本记录
          </div>
        ) : (
          <div className="space-y-1 p-2">
            {versions.map((v) => (
              <div
                key={v.id}
                className="flex items-start gap-2 rounded-md p-2 hover:bg-accent/50"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="text-xs">V{v.version_number}</Badge>
                    <span className="truncate text-sm">{v.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {v.word_count}字 &middot; {formatDate(v.created_at)}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => handleRestoreClick(v.id)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>恢复历史版本</DialogTitle>
            <DialogDescription>
              当前内容将保存为新版本，然后恢复到选定的历史版本。确认恢复？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={restoring}>
              取消
            </Button>
            <Button onClick={handleConfirmRestore} disabled={restoring}>
              {restoring && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              确认恢复
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
