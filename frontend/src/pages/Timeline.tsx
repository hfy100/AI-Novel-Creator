import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PageContainer } from '@/components/layout/PageContainer';
import { BackButton } from '@/components/shared/BackButton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useTimeline } from '@/hooks/useTimeline';
import { useProject } from '@/hooks/useProject';
import { useCharacter } from '@/hooks/useCharacter';
import type { TimelineEventType } from '@/types/timeline';
import {
  TIMELINE_EVENT_TYPE_LABELS as typeLabels,
  TIMELINE_EVENT_TYPE_COLORS as typeColors,
} from '@/types/timeline';

const EVENT_TYPES: TimelineEventType[] = ['background', 'plot', 'character'];

const SCENE_PRESETS = [
  '初次相遇',
  '告别场景',
  '战斗对决',
  '意外发现',
  '秘密揭露',
  '和解时刻',
  '庆祝宴会',
  '危机降临',
];

export default function Timeline() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const { fetchProject, currentProject } = useProject();
  const { loading, events, fetchEvents, createEvent, updateEvent, deleteEvent } = useTimeline();
  const { getCharacters, fetchCharacters } = useCharacter();

  const characters = getCharacters(projectId);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<string>('all');

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formTimePeriod, setFormTimePeriod] = useState('');
  const [formEventType, setFormEventType] = useState<string>('plot');
  const [formRelatedChars, setFormRelatedChars] = useState<string[]>([]);

  useEffect(() => {
    if (projectId) {
      fetchProject(projectId);
      fetchEvents(projectId);
      fetchCharacters(projectId);
    }
  }, [projectId, fetchProject, fetchEvents, fetchCharacters]);

  const filteredEvents = filterType === 'all'
    ? events
    : events.filter((e) => e.event_type === filterType);

  const resetForm = () => {
    setFormTitle('');
    setFormDesc('');
    setFormTimePeriod('');
    setFormEventType('plot');
    setFormRelatedChars([]);
  };

  const handleCreate = async () => {
    if (!formTitle.trim()) return;
    await createEvent(projectId, {
      title: formTitle.trim(),
      description: formDesc.trim() || undefined,
      time_period: formTimePeriod.trim() || undefined,
      event_type: formEventType,
      related_characters: formRelatedChars,
    });
    setCreateOpen(false);
    resetForm();
  };

  const handleEditOpen = (eventId: number) => {
    const event = events.find((e) => e.id === eventId);
    if (!event) return;
    setEditTarget(eventId);
    setFormTitle(event.title);
    setFormDesc(event.description || '');
    setFormTimePeriod(event.time_period || '');
    setFormEventType(event.event_type);
    setFormRelatedChars(event.related_characters || []);
  };

  const handleEditSave = async () => {
    if (!editTarget || !formTitle.trim()) return;
    await updateEvent(editTarget, {
      title: formTitle.trim(),
      description: formDesc.trim() || undefined,
      time_period: formTimePeriod.trim() || undefined,
      event_type: formEventType,
      related_characters: formRelatedChars,
    });
    setEditTarget(null);
    resetForm();
  };

  const handleDelete = async () => {
    if (deleteTarget === null) return;
    await deleteEvent(deleteTarget);
    setDeleteTarget(null);
  };

  const toggleRelatedChar = (charName: string) => {
    setFormRelatedChars((prev) =>
      prev.includes(charName)
        ? prev.filter((c) => c !== charName)
        : [...prev, charName],
    );
  };

  const applyPreset = (preset: string) => {
    setFormTitle(preset);
  };

  const renderForm = (isEdit: boolean) => (
    <div className="space-y-4 py-2">
      <div className="space-y-2">
        <Label>标题</Label>
        <Input
          value={formTitle}
          onChange={(e) => setFormTitle(e.target.value)}
          placeholder="事件标题..."
        />
      </div>
      <div className="space-y-2">
        <Label>描述</Label>
        <Textarea
          value={formDesc}
          onChange={(e) => setFormDesc(e.target.value)}
          placeholder="事件描述..."
          rows={4}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>时间时期</Label>
          <Input
            value={formTimePeriod}
            onChange={(e) => setFormTimePeriod(e.target.value)}
            placeholder="例如：第一年、远古时代"
          />
        </div>
        <div className="space-y-2">
          <Label>事件类型</Label>
          <Select value={formEventType} onValueChange={setFormEventType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EVENT_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {typeLabels[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>相关角色</Label>
        <div className="flex flex-wrap gap-2">
          {characters.map((char) => {
            const isSelected = formRelatedChars.includes(char.name);
            return (
              <Badge
                key={char.id}
                variant={isSelected ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => toggleRelatedChar(char.name)}
              >
                {char.name}
              </Badge>
            );
          })}
          {characters.length === 0 && (
            <span className="text-xs text-muted-foreground">暂无角色</span>
          )}
        </div>
      </div>
      {!isEdit && (
        <div className="space-y-2">
          <Label>快速选择场景</Label>
          <div className="flex flex-wrap gap-2">
            {SCENE_PRESETS.map((preset) => (
              <Badge
                key={preset}
                variant="outline"
                className="cursor-pointer"
                onClick={() => applyPreset(preset)}
              >
                {preset}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <PageContainer>
      <div className="mb-6">
        <BackButton to={`/project/${projectId}`} />
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">故事时间线</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {currentProject?.name || '项目'} 的事件时间线
            </p>
          </div>
          <div className="flex gap-2">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[140px]">
                <Filter className="mr-1 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                {EVENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {typeLabels[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-4 w-4" />
              添加事件
            </Button>
          </div>
        </div>
      </div>

      {loading && events.length === 0 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-4">
              <div className="h-4 w-20 animate-pulse rounded bg-muted" />
              <Card className="flex-1">
                <CardContent className="p-4">
                  <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-muted" />
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          message="暂无时间线事件"
          description="添加故事中的重要事件，构建完整的时间线"
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-4 w-4" />
              添加事件
            </Button>
          }
        />
      ) : (
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-[139px] top-0 bottom-0 w-0.5 bg-border" />

          <div className="space-y-6">
            {filteredEvents.map((event, index) => {
              const isLeft = index % 2 === 0;
              const colorClass = typeColors[event.event_type as TimelineEventType] || 'bg-gray-500';

              return (
                <div key={event.id} className="relative flex items-start gap-4">
                  {/* Time period label */}
                  <div className={`w-[120px] shrink-0 text-right text-sm ${isLeft ? '' : 'order-3'}`}>
                    {event.time_period && (
                      <span className="text-muted-foreground">{event.time_period}</span>
                    )}
                  </div>

                  {/* Timeline dot */}
                  <div className="relative z-10 mt-2 flex shrink-0 items-center justify-center">
                    <div className={`h-3 w-3 rounded-full ${colorClass}`} />
                  </div>

                  {/* Event card */}
                  <Card className={`flex-1 ${isLeft ? '' : 'order-2'}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{event.title}</h3>
                            <Badge variant="secondary" className="text-xs">
                              {typeLabels[event.event_type as TimelineEventType] || event.event_type}
                            </Badge>
                          </div>
                          {event.description && (
                            <p className="mt-1 text-sm text-muted-foreground line-clamp-3">
                              {event.description}
                            </p>
                          )}
                          {event.related_characters && event.related_characters.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {event.related_characters.map((char, ci) => (
                                <Badge key={ci} variant="outline" className="text-xs">
                                  {char}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="ml-2 flex shrink-0 gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditOpen(event.id)}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(event.id)}
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>添加时间线事件</DialogTitle>
            <DialogDescription>记录故事中的重要事件</DialogDescription>
          </DialogHeader>
          {renderForm(false)}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); resetForm(); }}>
              取消
            </Button>
            <Button onClick={handleCreate} disabled={!formTitle.trim()}>
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editTarget !== null} onOpenChange={(open) => { if (!open) { setEditTarget(null); resetForm(); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>编辑时间线事件</DialogTitle>
            <DialogDescription>修改事件信息</DialogDescription>
          </DialogHeader>
          {renderForm(true)}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditTarget(null); resetForm(); }}>
              取消
            </Button>
            <Button onClick={handleEditSave} disabled={!formTitle.trim()}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="确认删除"
        description="确定要删除这个时间线事件吗？此操作不可撤销。"
        confirmText="删除"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </PageContainer>
  );
}
