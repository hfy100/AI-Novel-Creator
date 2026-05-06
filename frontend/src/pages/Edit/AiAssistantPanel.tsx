import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Wand2, History, PanelRightClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/stores/uiStore';
import { AiToolsTab } from './AiToolsTab';
import { VersionHistoryTab } from './VersionHistoryTab';

interface AiAssistantPanelProps {
  content: string;
  projectId: number;
  selectedChapterId: number | null;
  onApplyResult: (content: string) => void;
  onRestoreVersion: (content: string) => void;
}

export function AiAssistantPanel({
  content, projectId, selectedChapterId, onApplyResult, onRestoreVersion,
}: AiAssistantPanelProps) {
  const setAiPanelOpen = useUIStore((s) => s.setAiPanelOpen);

  return (
    <div className="flex h-full flex-col border-l bg-background">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <h2 className="text-sm font-semibold">AI 助手</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setAiPanelOpen(false)}
        >
          <PanelRightClose className="h-4 w-4" />
        </Button>
      </div>

      <Tabs defaultValue="tools" className="flex flex-1 flex-col">
        <TabsList className="mx-3 mt-2 grid w-auto grid-cols-2">
          <TabsTrigger value="tools" className="gap-1 text-xs">
            <Wand2 className="h-3.5 w-3.5" /> AI 工具
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1 text-xs">
            <History className="h-3.5 w-3.5" /> 版本历史
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tools" className="flex-1 overflow-hidden mt-0">
          <AiToolsTab
            content={content}
            projectId={projectId}
            onApplyResult={onApplyResult}
          />
        </TabsContent>

        <TabsContent value="history" className="flex-1 overflow-hidden mt-0">
          <VersionHistoryTab
            chapterId={selectedChapterId}
            onRestore={onRestoreVersion}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
