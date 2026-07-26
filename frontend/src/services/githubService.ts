import apiClient from './apiClient';
import { CreatePRRequest, PullRequest } from '../types';

export const githubService = {
  createPullRequest: async (request: CreatePRRequest): Promise<PullRequest> => {
    const response = await apiClient.post<PullRequest>('/github/create-pr', request);
    return response.data;
  },
};
