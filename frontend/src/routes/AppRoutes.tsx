import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { DashboardPage } from '../pages/DashboardPage';
import { UploadPage } from '../pages/UploadPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { ProjectSummaryPage } from '../pages/ProjectSummaryPage';
import { AnalysisPage } from '../pages/AnalysisPage';
import { TestRunnerPage } from '../pages/TestRunnerPage';
import { GitHubPRPage } from '../pages/GitHubPRPage';
import { SettingsPage } from '../pages/SettingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const AppRoutes: React.FC = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId/summary" element={<ProjectSummaryPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/test-runner" element={<TestRunnerPage />} />
        <Route path="/github-pr" element={<GitHubPRPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
};
