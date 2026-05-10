export interface Chapter {
  id: number;
  project_id: number;
  title: string;
  summary: string | null;
  outline: Record<string, unknown>;
  content: string | null;
  order: number;
  word_count: number;
  status: string;
}

export interface ChapterCreate {
  project_id: number;
  title: string;
  summary?: string;
  outline?: Record<string, unknown>;
  content?: string;
}

export interface ChapterUpdate {
  title?: string;
  summary?: string;
  outline?: Record<string, unknown>;
  content?: string;
  word_count?: number;
  status?: string;
  order?: number;
}
