export enum ProjectStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DRAFT = 'draft',
  PAUSED = 'paused',
}

export enum Genre {
  FANTASY = 'fantasy',
  SCIFI = 'scifi',
  ROMANCE = 'romance',
  MYSTERY = 'mystery',
  ADVENTURE = 'adventure',
  HISTORICAL = 'historical',
  URBAN = 'urban',
  WUXIA = 'wuxia',
  XIANXIA = 'xianxia',
  HORROR = 'horror',
}

export enum CharacterRole {
  PROTAGONIST = 'protagonist',
  SUPPORTING = 'supporting',
  ANTAGONIST = 'antagonist',
  MENTOR = 'mentor',
  ALLY = 'ally',
}

export enum ChapterStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  REVIEW = 'review',
}

export enum AiEditAction {
  POLISH = 'polish',
  CHECK_CONSISTENCY = 'check_consistency',
  EXPAND = 'expand',
  CONTINUE = 'continue',
  GENERATE_DIALOGUE = 'generate_dialogue',
  STYLE_CHECK = 'style_check',
  PLOT_SUGGEST = 'plot_suggest',
  CHARACTER_VOICE = 'character_voice',
}

export enum TaskStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
}
