import apiClient from './apiClient';
import { AIGenerateTestRequest, AIGenerateTestResponse, AIGenerateFixResponse } from '../types';

export const aiService = {
  generateTests: async (request: AIGenerateTestRequest): Promise<AIGenerateTestResponse> => {
    const response = await apiClient.post<AIGenerateTestResponse>('/ai/generate-tests', request);
    return response.data;
  },

  generateFix: async (vulnerability_id: string, project_id: string): Promise<AIGenerateFixResponse> => {
    const response = await apiClient.post<AIGenerateFixResponse>(
      '/ai/generate-fix',
      null,
      { params: { vulnerability_id, project_id } }
    );
    return response.data;
  },
};
