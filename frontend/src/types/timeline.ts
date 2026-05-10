export interface TimelineEvent {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  time_period: string | null;
  event_type: string; // 'background' | 'plot' | 'character'
  related_characters: string[];
  order: number;
  created_at: string;
  updated_at: string;
}

export interface TimelineEventCreate {
  title: string;
  description?: string;
  time_period?: string;
  event_type?: string;
  related_characters?: string[];
}

export interface TimelineEventUpdate {
  title?: string;
  description?: string;
  time_period?: string;
  event_type?: string;
  related_characters?: string[];
  order?: number;
}

export type TimelineEventType = 'background' | 'plot' | 'character';

export const TIMELINE_EVENT_TYPE_LABELS: Record<TimelineEventType, string> = {
  background: '背景',
  plot: '剧情',
  character: '角色',
};

export const TIMELINE_EVENT_TYPE_COLORS: Record<TimelineEventType, string> = {
  background: 'bg-blue-500',
  plot: 'bg-amber-500',
  character: 'bg-green-500',
};
