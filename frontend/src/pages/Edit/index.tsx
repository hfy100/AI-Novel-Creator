import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Panel, Group, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ChapterSidebar } from './ChapterSidebar';
import { MainEditor } from './MainEditor';
import { AiAssistantPanel } from './AiAssistantPanel';
import { useChapter } from '@/hooks/useChapter';
import { useEditorStore } from '@/stores/editorStore';
import { useUIStore } from '@/stores/uiStore';
import { chapterAPI } from '@/api/chapters';
import type { Chapter } from '@/types';

/**
 * FH-02: 计算 HTML 内容中的纯文本字数
 * 使用 DOMParser 而非正则，更可靠
 */
function countCharacters(html: string): number {
  if (!html) return 0;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body.innerText.length;
}

export default function EditPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || '0');

  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const { getChapters, fetchChapters, createChapter, deleteChapter, updateChapter } = useChapter();
  const chapters = getChapters(projectId);

  const { currentChapterId, setCurrentChapterId, hasUnsavedChanges, setHasUnsavedChanges } = useEditorStore();
  const aiPanelOpen = useUIStore((s) => s.aiPanelOpen);

  useEffect(() => {
    if (projectId) {
      fetchChapters(projectId);
    }
  }, [projectId, fetchChapters]);

  const selectChapter = useCallback((chapter: Chapter) => {
    setCurrentChapterId(chapter.id);
    setContent(chapter.content || '');
    setHasUnsavedChanges(false);
  }, [setCurrentChapterId, setHasUnsavedChanges]);

  useEffect(() => {
    // Auto-select first chapter if none selected
    if (chapters.length > 0 && !currentChapterId) {
      const sorted = [...chapters].sort((a, b) => a.order - b.order);
      selectChapter(sorted[0]);
    }
  }, [chapters.length, currentChapterId, selectChapter]);

  const handleContentChange = useCallback((newContent: string) => {
    setContent(newContent);
    setHasUnsavedChanges(true);
  }, [setHasUnsavedChanges]);

  const handleSave = useCallback(async () => {
    if (!currentChapterId) return;
    setSaving(true);
    try {
      await chapterAPI.update(currentChapterId, { content });
      setHasUnsavedChanges(false);
    } catch {
      // silently fail, auto-save will retry
    } finally {
      setSaving(false);
    }
  }, [currentChapterId, content, setHasUnsavedChanges]);

  const handleCreateChapter = useCallback(async () => {
    const chapter = await createChapter({
      project_id: projectId,
      title: `第${chapters.length + 1}章`,
    });
    if (chapter) {
      selectChapter(chapter);
    }
  }, [projectId, chapters.length, createChapter, selectChapter]);

  const handleDeleteChapter = useCallback(async (chapterId: number) => {
    const success = await deleteChapter(projectId, chapterId);
    if (success) {
      if (currentChapterId === chapterId) {
        const remaining = chapters.filter((c) => c.id !== chapterId);
        if (remaining.length > 0) {
          selectChapter(remaining[0]);
        } else {
          setCurrentChapterId(null);
          setContent('');
        }
      }
    }
  }, [projectId, deleteChapter, currentChapterId, chapters, selectChapter, setCurrentChapterId]);

  const handleRenameChapter = useCallback(async (chapterId: number, title: string) => {
    await updateChapter(projectId, chapterId, { title });
  }, [projectId, updateChapter]);

  const handleReorderChapters = useCallback(async (reordered: Chapter[]) => {
    // Optimistic update: update each chapter's order
    for (let i = 0; i < reordered.length; i++) {
      if (reordered[i].order !== i) {
        chapterAPI.update(reordered[i].id, { order: i }).catch(() => {});
      }
    }
    // Refresh chapters from server
    fetchChapters(projectId);
  }, [fetchChapters, projectId]);

  const handleApplyAiResult = useCallback((newContent: string) => {
    setContent(newContent);
    setHasUnsavedChanges(true);
  }, [setHasUnsavedChanges]);

  const handleRestoreVersion = useCallback((restoredContent: string) => {
    setContent(restoredContent);
    setHasUnsavedChanges(true);
  }, [setHasUnsavedChanges]);

  return (
    <TooltipProvider>
      <div className="flex h-[calc(100vh-8rem)] flex-col overflow-hidden">
        <Group orientation="horizontal" className="flex-1">
          <Panel defaultSize={18} minSize={12} maxSize={30} collapsible>
            <ChapterSidebar
              chapters={chapters}
              selectedChapterId={currentChapterId}
              onSelectChapter={selectChapter}
              onCreateChapter={handleCreateChapter}
              onDeleteChapter={handleDeleteChapter}
              onRenameChapter={handleRenameChapter}
              onReorderChapters={handleReorderChapters}
              hasUnsavedChanges={hasUnsavedChanges}
            />
          </Panel>

          <PanelResizeHandle className="w-px bg-border hover:bg-accent transition-colors" />

          <Panel defaultSize={aiPanelOpen ? 55 : 82} minSize={40}>
            <MainEditor
              content={content}
              onContentChange={handleContentChange}
              selectedChapterId={currentChapterId}
              onSave={handleSave}
              saving={saving}
            />
          </Panel>

          {aiPanelOpen && (
            <>
              <PanelResizeHandle className="w-px bg-border hover:bg-accent transition-colors" />
              <Panel defaultSize={27} minSize={20} maxSize={40} collapsible>
                <AiAssistantPanel
                  content={content}
                  projectId={projectId}
                  selectedChapterId={currentChapterId}
                  onApplyResult={handleApplyAiResult}
                  onRestoreVersion={handleRestoreVersion}
                />
              </Panel>
            </>
          )}
        </Group>

        {/* StatusBar */}
        <div className="flex items-center justify-between border-t bg-background px-4 py-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span>{chapters.length} 章</span>
            <span>{countCharacters(content)} 字</span>
            {hasUnsavedChanges && <span className="text-yellow-500">未保存更改</span>}
            {!hasUnsavedChanges && currentChapterId && <span className="text-green-500">已保存</span>}
          </div>
          <div className="flex items-center gap-4">
            {saving && <span className="text-yellow-500">保存中...</span>}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
