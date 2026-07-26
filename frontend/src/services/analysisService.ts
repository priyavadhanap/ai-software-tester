import apiClient from './apiClient';
import { Analysis, Vulnerability, AnalysisStatistics } from '../types';

export const analysisService = {
  scanProject: async (project_id: string): Promise<Analysis> => {
    const response = await apiClient.post<Analysis>('/analysis/scan', { project_id });
    return response.data;
  },

  getResults: async (project_id: string): Promise<Vulnerability[]> => {
    const response = await apiClient.get<Vulnerability[]>(`/analysis/results/${project_id}`);
    return response.data;
  },

  getStatistics: async (project_id: string): Promise<AnalysisStatistics> => {
    const response = await apiClient.get<AnalysisStatistics>(`/analysis/statistics/${project_id}`);
    return response.data;
  },
};
