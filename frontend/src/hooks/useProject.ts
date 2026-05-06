import { useState, useCallback } from 'react';
import { projectAPI } from '@/api/projects';
import { useProjectStore } from '@/stores/projectStore';
import type { ProjectCreate, ProjectUpdate } from '@/types';

export function useProject() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    projects,
    currentProject,
    setProjects,
    setCurrentProject,
    addProject,
    updateProject,
    removeProject,
  } = useProjectStore();

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectAPI.list();
      setProjects(data.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载项目失败');
    } finally {
      setLoading(false);
    }
  }, [setProjects]);

  const fetchProject = useCallback(async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectAPI.get(id);
      setCurrentProject(data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载项目失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [setCurrentProject]);

  const createProject = useCallback(async (data: ProjectCreate) => {
    setLoading(true);
    setError(null);
    try {
      const project = await projectAPI.create(data);
      addProject(project);
      return project;
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建项目失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [addProject]);

  const updateProjectById = useCallback(async (id: number, data: ProjectUpdate) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await projectAPI.update(id, data);
      updateProject(id, updated);
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新项目失败');
      return null;
    } finally {
      setLoading(false);
    }
  }, [updateProject]);

  const deleteProject = useCallback(async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await projectAPI.delete(id);
      removeProject(id);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除项目失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, [removeProject]);

  return {
    projects,
    currentProject,
    loading,
    error,
    fetchProjects,
    fetchProject,
    createProject,
    updateProject: updateProjectById,
    deleteProject,
  };
}
