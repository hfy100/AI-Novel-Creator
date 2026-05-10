import type { TaskStatus } from './enums';

export interface AsyncTask {
  task_id: string;
  type: string;
  status: TaskStatus;
  progress: number;
  result: Record<string, unknown> | null;
  error: string | null;
  created_at: number;
  started_at: number | null;
  completed_at: number | null;
}

export interface TaskResponse {
  task_id: string;
  status: string;
  message: string;
}

export interface ContentGenerateRequest {
  project_id: number;
  chapter_outline?: Record<string, unknown>;
  characters?: number[];
  style?: string;
  word_count?: number;
}

export interface NovelGenerateRequest {
  project_id: number;
  target_word_count?: number;
  chapters_count?: number;
  style?: string;
}

export interface AiEditRequest {
  action: string;
  content: string;
  project_id: number;
  style?: string;
  character_name?: string;
  custom_instruction?: string;
}

export interface WorldbuildingGenerateRequest {
  project_id: number;
  concept?: string;
  genre?: string;
  themes?: string[];
}

export interface CharacterGenerateRequest {
  project_id: number;
  role?: string;
  story_context?: string;
  genre?: string;
}

export interface CharacterDialogueRequest {
  project_id: number;
  character_id: number;
  situation: string;
  other_character_ids?: number[];
  dialogue_history?: { character: string; dialogue: string }[];
  world_setting?: string;
}

export interface RoleplaySceneRequest {
  project_id: number;
  character_ids: number[];
  scenario: string;
  direction?: string;
  history?: { content: string }[];
}

export interface RoleplaySceneResponse {
  status: string;
  scene: string;
  characters: string[];
  model: string;
}

export interface NovelChapterResult {
  chapter_id: number | null;
  title: string;
  word_count: number;
  order: number | null;
  error?: string;
}

export interface NovelGenerateResponse {
  status: string;
  project_id: number;
  total_word_count: number;
  chapters: NovelChapterResult[];
  message: string;
}
