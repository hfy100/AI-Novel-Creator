import { create } from 'zustand';
import type { Project, Character, Chapter, Outline } from '@/types';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  charactersByProject: Record<number, Character[]>;
  chaptersByProject: Record<number, Chapter[]>;
  outlinesByProject: Record<number, Outline[]>;
  loading: boolean;
  error: string | null;

  setProjects: (projects: Project[]) => void;
  setCurrentProject: (project: Project | null) => void;
  setCharacters: (projectId: number, characters: Character[]) => void;
  setChapters: (projectId: number, chapters: Chapter[]) => void;
  setOutlines: (projectId: number, outlines: Outline[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  addProject: (project: Project) => void;
  updateProject: (id: number, updates: Partial<Project>) => void;
  removeProject: (id: number) => void;

  addCharacter: (projectId: number, character: Character) => void;
  updateCharacter: (projectId: number, id: number, updates: Partial<Character>) => void;
  removeCharacter: (projectId: number, id: number) => void;

  addChapter: (projectId: number, chapter: Chapter) => void;
  updateChapter: (projectId: number, id: number, updates: Partial<Chapter>) => void;
  removeChapter: (projectId: number, id: number) => void;
}

export const useProjectStore = create<ProjectState>()((set) => ({
  projects: [],
  currentProject: null,
  charactersByProject: {},
  chaptersByProject: {},
  outlinesByProject: {},
  loading: false,
  error: null,

  setProjects: (projects) => set({ projects }),
  setCurrentProject: (project) => set({ currentProject: project }),
  setCharacters: (projectId, characters) =>
    set((state) => ({
      charactersByProject: { ...state.charactersByProject, [projectId]: characters },
    })),
  setChapters: (projectId, chapters) =>
    set((state) => ({
      chaptersByProject: { ...state.chaptersByProject, [projectId]: chapters },
    })),
  setOutlines: (projectId, outlines) =>
    set((state) => ({
      outlinesByProject: { ...state.outlinesByProject, [projectId]: outlines },
    })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  addProject: (project) =>
    set((state) => ({ projects: [...state.projects, project] })),

  updateProject: (id, updates) =>
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...updates } : p,
      ),
      currentProject:
        state.currentProject?.id === id
          ? { ...state.currentProject, ...updates }
          : state.currentProject,
    })),

  removeProject: (id) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      currentProject:
        state.currentProject?.id === id ? null : state.currentProject,
    })),

  addCharacter: (projectId, character) =>
    set((state) => ({
      charactersByProject: {
        ...state.charactersByProject,
        [projectId]: [
          ...(state.charactersByProject[projectId] || []),
          character,
        ],
      },
    })),

  updateCharacter: (projectId, id, updates) =>
    set((state) => ({
      charactersByProject: {
        ...state.charactersByProject,
        [projectId]: (state.charactersByProject[projectId] || []).map((c) =>
          c.id === id ? { ...c, ...updates } : c,
        ),
      },
    })),

  removeCharacter: (projectId, id) =>
    set((state) => ({
      charactersByProject: {
        ...state.charactersByProject,
        [projectId]: (state.charactersByProject[projectId] || []).filter(
          (c) => c.id !== id,
        ),
      },
    })),

  addChapter: (projectId, chapter) =>
    set((state) => ({
      chaptersByProject: {
        ...state.chaptersByProject,
        [projectId]: [
          ...(state.chaptersByProject[projectId] || []),
          chapter,
        ],
      },
    })),

  updateChapter: (projectId, id, updates) =>
    set((state) => ({
      chaptersByProject: {
        ...state.chaptersByProject,
        [projectId]: (state.chaptersByProject[projectId] || []).map((c) =>
          c.id === id ? { ...c, ...updates } : c,
        ),
      },
    })),

  removeChapter: (projectId, id) =>
    set((state) => ({
      chaptersByProject: {
        ...state.chaptersByProject,
        [projectId]: (state.chaptersByProject[projectId] || []).filter(
          (c) => c.id !== id,
        ),
      },
    })),
}));
