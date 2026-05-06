import { create } from 'zustand';

interface EditorState {
  currentChapterId: number | null;
  hasUnsavedChanges: boolean;
  ghostText: string | null;
  aiOperation: string | null;

  setCurrentChapterId: (id: number | null) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  setGhostText: (text: string | null) => void;
  setAiOperation: (operation: string | null) => void;
  reset: () => void;
}

const initialState = {
  currentChapterId: null,
  hasUnsavedChanges: false,
  ghostText: null,
  aiOperation: null,
};

export const useEditorStore = create<EditorState>()((set) => ({
  ...initialState,

  setCurrentChapterId: (id) => set({ currentChapterId: id }),
  setHasUnsavedChanges: (hasChanges) => set({ hasUnsavedChanges: hasChanges }),
  setGhostText: (text) => set({ ghostText: text }),
  setAiOperation: (operation) => set({ aiOperation: operation }),
  reset: () => set(initialState),
}));
