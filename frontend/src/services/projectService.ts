import apiClient from './apiClient';
import { UploadResponse, ProjectSummary, Project } from '../types';
import { AxiosRequestConfig } from 'axios';

export const projectService = {
  listProjects: async (): Promise<Project[]> => {
    const response = await apiClient.get<Project[]>('/projects/');
    return response.data;
  },

  uploadZip: async (
    file: File,
    onUploadProgress?: (progressEvent: any) => void
  ): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const config: AxiosRequestConfig = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    };

    const response = await apiClient.post<UploadResponse>('/projects/upload', formData, config);
    return response.data;
  },

  importGithub: async (repository_url: string, branch: string = 'main'): Promise<any> => {
    const response = await apiClient.post('/projects/github-import', { repository_url, branch });
    return response.data;
  },

  getProjectSummary: async (project_id: string): Promise<ProjectSummary> => {
    const response = await apiClient.get<ProjectSummary>(`/projects/${project_id}/summary`);
    return response.data;
  },
};
