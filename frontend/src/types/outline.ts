export interface Outline {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  order: number;
  status: string;
  chapter_id: number | null;
  estimated_word_count: number;
  created_at: string;
  updated_at: string;
}

export interface OutlineCreate {
  title: string;
  description?: string;
  estimated_word_count?: number;
}

export interface OutlineUpdate {
  title?: string;
  description?: string;
  estimated_word_count?: number;
  order?: number;
  status?: string;
}

export interface OutlineGenerateRequest {
  project_id: number;
  target_word_count?: number;
  chapters_count?: number;
  style?: string;
}

export interface OutlineReorderItem {
  id: number;
  order: number;
}
