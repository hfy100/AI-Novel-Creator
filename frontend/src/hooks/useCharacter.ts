import { useState, useCallback } from 'react';
import { characterAPI } from '@/api/characters';
import { characterGenAPI } from '@/api/tasks';
import { useProjectStore } from '@/stores/projectStore';
import type { CharacterCreate, CharacterUpdate, CharacterGenerateRequest } from '@/types';

export function useCharacter() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const {
    charactersByProject,
    setCharacters,
    addCharacter,
    updateCharacter,
    removeCharacter,
  } = useProjectStore();

  const fetchCharacters = useCallback(async (projectId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await characterAPI.list(projectId);
      setCharacters(projectId, data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载角色失败');
      return [];
    } finally {
      setLoading(false);
    }
  }, [setCharacters]);

  const createCharacter = useCallback(async (projectId: number, data: CharacterCreate) => {
    setLoading(true);
    setError(null);
    try {
      const character = await characterAPI.create(projectId, data);
      addCharacter(projectId, character);
      return character;
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建角色失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [addCharacter]);

  const updateCharacterById = useCallback(async (
    projectId: number,
    characterId: number,
    data: CharacterUpdate,
  ) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await characterAPI.update(projectId, characterId, data);
      updateCharacter(projectId, characterId, updated);
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新角色失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [updateCharacter]);

  const deleteCharacter = useCallback(async (projectId: number, characterId: number) => {
    setLoading(true);
    setError(null);
    try {
      await characterAPI.delete(projectId, characterId);
      removeCharacter(projectId, characterId);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除角色失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, [removeCharacter]);

  const generateCharacter = useCallback(async (data: CharacterGenerateRequest) => {
    setGenerating(true);
    setError(null);
    try {
      const result = await characterGenAPI.generate(data);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI生成角色失败');
      return null;
    } finally {
      setGenerating(false);
    }
  }, []);

  const getCharacters = useCallback(
    (projectId: number) => charactersByProject[projectId] || [],
    [charactersByProject],
  );

  return {
    loading,
    error,
    generating,
    getCharacters,
    fetchCharacters,
    createCharacter,
    updateCharacter: updateCharacterById,
    deleteCharacter,
    generateCharacter,
  };
}
