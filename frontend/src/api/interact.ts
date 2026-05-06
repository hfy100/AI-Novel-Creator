import { api } from './client';
import type { ApiResponse, CharacterDialogueRequest } from '@/types';

export const interactAPI = {
  characterDialogue: (data: CharacterDialogueRequest) =>
    api<ApiResponse>('/api/v1/interact/character-dialogue', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
