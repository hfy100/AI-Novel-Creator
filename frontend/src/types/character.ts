export interface Character {
  id: number;
  project_id: number;
  name: string;
  role: string | null;
  basic_info: Record<string, unknown>;
  personality: Record<string, unknown>;
  background: string | null;
  motivation: string | null;
  speech_style: string | null;
  created_at: string;
  updated_at: string;
}

export interface CharacterCreate {
  name: string;
  role?: string;
  basic_info?: Record<string, unknown>;
  personality?: Record<string, unknown>;
  background?: string;
  motivation?: string;
  speech_style?: string;
}

export interface CharacterUpdate {
  name?: string;
  role?: string;
  basic_info?: Record<string, unknown>;
  personality?: Record<string, unknown>;
  background?: string;
  motivation?: string;
  speech_style?: string;
}
