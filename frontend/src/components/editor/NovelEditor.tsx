import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import CharacterCount from '@tiptap/extension-character-count';
import { cn } from '@/lib/utils';
import type { Editor } from '@tiptap/react';

interface NovelEditorProps {
  content: string;
  onContentChange: (content: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
  onEditorReady?: (editor: Editor) => void;
}

export function NovelEditor({
  content,
  onContentChange,
  placeholder = '在这里编辑小说内容...',
  className,
  readOnly = false,
  onEditorReady,
}: NovelEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder,
      }),
      Highlight.configure({
        multicolor: true,
      }),
      CharacterCount,
    ],
    content,
    editable: !readOnly,
    onUpdate: ({ editor: e }) => {
      onContentChange(e.getHTML());
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm sm:prose-base max-w-none min-h-[60vh] px-8 py-6',
          'focus:outline-none',
          'dark:prose-invert',
          'font-[inherit] leading-[1.8]',
        ),
      },
    },
  });

  // FC-01: 监听 content 变化，当章节切换时更新编辑器内容
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || '');
    }
  }, [editor, content]);

  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  if (!editor) return null;

  const wordCount = editor.storage.characterCount.characters();

  return (
    <div className={cn('relative', className)}>
      <EditorContent editor={editor} />
      <div className="absolute bottom-2 right-4 text-xs text-muted-foreground">
        {wordCount} 字
      </div>
    </div>
  );
}
