import { api } from './client';
import type { ApiResponse, CharacterDialogueRequest, RoleplaySceneRequest, RoleplaySceneResponse } from '@/types';

export const interactAPI = {
  characterDialogue: (data: CharacterDialogueRequest) =>
    api<ApiResponse>('/api/v1/interact/character-dialogue', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  roleplayScene: (data: RoleplaySceneRequest) =>
    api<RoleplaySceneResponse>('/api/v1/interact/roleplay-scene', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
