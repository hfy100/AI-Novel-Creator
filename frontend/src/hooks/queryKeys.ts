/**
 * react-query Query Key 工厂
 *
 * 集中管理所有 query key，确保缓存失效策略正确。
 */

export const queryKeys = {
  // Projects
  projects: {
    all: ['projects'] as const,
    list: (skip = 0, limit = 100) => [...queryKeys.projects.all, skip, limit] as const,
    detail: (id: number) => [...queryKeys.projects.all, id] as const,
  },

  // Characters
  characters: {
    all: ['characters'] as const,
    byProject: (projectId: number) => [...queryKeys.characters.all, 'project', projectId] as const,
    detail: (projectId: number, characterId: number) =>
      [...queryKeys.characters.all, projectId, characterId] as const,
  },

  // Chapters
  chapters: {
    all: ['chapters'] as const,
    byProject: (projectId: number) => [...queryKeys.chapters.all, 'project', projectId] as const,
    detail: (chapterId: number) => [...queryKeys.chapters.all, 'detail', chapterId] as const,
  },

  // Outlines
  outlines: {
    all: ['outlines'] as const,
    byProject: (projectId: number) => [...queryKeys.outlines.all, 'project', projectId] as const,
    detail: (outlineId: number) => [...queryKeys.outlines.all, 'detail', outlineId] as const,
  },

  // Versions
  versions: {
    all: ['versions'] as const,
    byChapter: (chapterId: number) => [...queryKeys.versions.all, chapterId] as const,
  },

  // Tasks
  tasks: {
    all: ['tasks'] as const,
    detail: (taskId: string) => [...queryKeys.tasks.all, taskId] as const,
  },

  // Health
  health: {
    all: ['health'] as const,
    minimax: ['health', 'minimax'] as const,
  },
} as const;
