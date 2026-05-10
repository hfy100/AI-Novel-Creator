import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { NovelEditor } from '@/components/editor/NovelEditor';
import { useEditorStore } from '@/stores/editorStore';
import { useAutoSave } from '@/hooks/useAutoSave';
import { EditorToolbar } from './EditorToolbar';
import { exportAPI } from '@/api/export';
import type { Editor } from '@tiptap/react';

interface MainEditorProps {
  content: string;
  onContentChange: (content: string) => void;
  selectedChapterId: number | null;
  onSave: () => Promise<void>;
  saving: boolean;
}

export function MainEditor({
  content, onContentChange, selectedChapterId, onSave, saving,
}: MainEditorProps) {
  const { id } = useParams<{ id: string }>();
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);
  const [readingMode, setReadingMode] = useState(false);
  const setHasUnsavedChanges = useEditorStore((s) => s.setHasUnsavedChanges);

  const { trigger: triggerAutoSave } = useAutoSave({
    onSave,
    enabled: !!selectedChapterId && content.length > 0,
  });

  const handleContentChange = useCallback((newContent: string) => {
    onContentChange(newContent);
    setHasUnsavedChanges(true);
    triggerAutoSave();
  }, [onContentChange, setHasUnsavedChanges, triggerAutoSave]);

  const handleExport = useCallback((format: 'txt' | 'docx' | 'markdown') => {
    if (!id) return;
    window.open(exportAPI[format](parseInt(id)), '_blank');
  }, [id]);

  const handleEditorReady = useCallback((editor: Editor) => {
    setEditorInstance(editor);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        onSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSave]);

  return (
    <TooltipProvider>
      <div className="flex h-full flex-col bg-background">
        {!readingMode && (
          <EditorToolbar
            editor={editorInstance}
            readingMode={readingMode}
            onToggleReadingMode={() => setReadingMode(!readingMode)}
            onExport={handleExport}
          />
        )}

        <div className="relative flex-1 overflow-hidden">
          {readingMode && (
            <div className="absolute right-3 top-3 z-10">
              <button
                className="rounded-md bg-background/80 px-3 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur hover:bg-background"
                onClick={() => setReadingMode(false)}
              >
                退出阅读模式
              </button>
            </div>
          )}
          <NovelEditor
            key={selectedChapterId}
            content={content}
            onContentChange={handleContentChange}
            readOnly={false}
            onEditorReady={handleEditorReady}
            className="h-full overflow-y-auto"
          />
        </div>

        <div className="flex items-center justify-between border-t bg-background px-3 py-1 text-xs text-muted-foreground">
          <span>
            {editorInstance?.storage?.characterCount?.characters() ?? 0} 字
          </span>
          <span className="flex items-center gap-2">
            {saving && <span className="text-yellow-500">保存中...</span>}
          </span>
        </div>
      </div>
    </TooltipProvider>
  );
}
