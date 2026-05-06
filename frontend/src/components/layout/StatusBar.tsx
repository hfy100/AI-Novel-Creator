interface StatusBarProps {
  wordCount?: number;
  aiStatus?: 'idle' | 'generating' | 'error';
  autoSaveStatus?: 'saved' | 'saving' | 'unsaved' | 'idle';
}

export function StatusBar({
  wordCount = 0,
  aiStatus = 'idle',
  autoSaveStatus = 'idle',
}: StatusBarProps) {
  return (
    <div className="flex w-full items-center gap-4">
      <span>字数: {wordCount}</span>

      <span>
        AI:{' '}
        {aiStatus === 'generating'
          ? '生成中...'
          : aiStatus === 'error'
            ? '异常'
            : '就绪'}
      </span>

      <span>
        {autoSaveStatus === 'saved'
          ? '已保存'
          : autoSaveStatus === 'saving'
            ? '保存中...'
            : autoSaveStatus === 'unsaved'
              ? '未保存'
              : ''}
      </span>
    </div>
  );
}
