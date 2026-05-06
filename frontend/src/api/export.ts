import { API_BASE_URL } from '@/constants/config';

export const exportAPI = {
  txt: (projectId: number) =>
    `${API_BASE_URL}/api/v1/export/project/${projectId}/txt`,
  docx: (projectId: number) =>
    `${API_BASE_URL}/api/v1/export/project/${projectId}/docx`,
  markdown: (projectId: number) =>
    `${API_BASE_URL}/api/v1/export/project/${projectId}/markdown`,
};
