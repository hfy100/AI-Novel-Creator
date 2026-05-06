export interface Project {
  id: number;
  name: string;
  genre: string | null;
  theme: string | null;
  description: string | null;
  world_setting: Record<string, unknown>;
  initial_concept: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  genre?: string;
  theme?: string;
  description?: string;
  world_setting?: Record<string, unknown>;
  initial_concept?: string;
}

export interface ProjectUpdate {
  name?: string;
  genre?: string;
  theme?: string;
  description?: string;
  world_setting?: Record<string, unknown>;
  initial_concept?: string;
  status?: string;
}
