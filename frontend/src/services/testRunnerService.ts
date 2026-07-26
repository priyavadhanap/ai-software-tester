import apiClient from './apiClient';
import { TestExecutionRequest, TestRun } from '../types';

export const testRunnerService = {
  executeTests: async (request: TestExecutionRequest): Promise<TestRun> => {
    const response = await apiClient.post<TestRun>('/test-runner/execute', request);
    return response.data;
  },

  getTestRun: async (test_run_id: string): Promise<TestRun> => {
    const response = await apiClient.get<TestRun>(`/test-runner/${test_run_id}`);
    return response.data;
  },
};
