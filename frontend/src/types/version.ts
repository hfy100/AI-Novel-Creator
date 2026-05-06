export interface ChapterVersion {
  id: number;
  chapter_id: number;
  version_number: number;
  title: string;
  content: string;
  word_count: number;
  created_at: string | null;
}

export interface VersionListItem {
  id: number;
  version_number: number;
  title: string;
  word_count: number;
  created_at: string | null;
}

export interface VersionListResponse {
  chapter_id: number;
  current_title: string;
  current_word_count: number;
  versions: VersionListItem[];
  total_versions: number;
}
