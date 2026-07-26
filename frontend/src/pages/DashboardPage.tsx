import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { projectService } from '../services/projectService';
import { Project } from '../types';
import { ShieldAlert, PlayCircle, FolderGit2, GitPullRequest, Sparkles, ArrowUpRight } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await projectService.listProjects();
        setProjects(list);
      } catch (err: any) {
        setLoadError(err.response?.data?.detail || 'Could not reach the backend API.');
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Platform Overview</h2>
        <p className="text-slate-400 text-sm">Real-time status of security scans, test runs, and automated pull requests.</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <FolderGit2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Active Projects</p>
            <p className="text-2xl font-bold text-slate-100">{projects.length}</p>
          </div>
        </Card>

        <Card className="flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Vulnerabilities</p>
            <p className="text-2xl font-bold text-slate-100">&mdash;</p>
            <p className="text-[11px] text-slate-500">Run a scan on the Security Analysis page</p>
          </div>
        </Card>

        <Card className="flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <PlayCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Test Executions</p>
            <p className="text-2xl font-bold text-slate-100">&mdash;</p>
            <p className="text-[11px] text-slate-500">Tracked per run on the Test Runner page</p>
          </div>
        </Card>

        <Card className="flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <GitPullRequest className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Pull Requests Created</p>
            <p className="text-2xl font-bold text-slate-100">&mdash;</p>
            <p className="text-[11px] text-slate-500">Tracked per session on the Pull Requests page</p>
          </div>
        </Card>
      </div>

      {loadError && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
          {loadError}
        </div>
      )}

      {projects.length === 0 && !loadError ? (
        <Card title="Get Started" description="Upload a project or import a GitHub repository to begin scanning, testing, and generating reports.">
          <div className="flex items-center space-x-3">
            <Badge variant="info">No projects yet</Badge>
            <Link to="/upload" className="text-sm text-blue-400 hover:text-blue-300 flex items-center">
              Upload a project <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>
      ) : (
        <Card title="Recent Projects" description="Most recently uploaded or imported projects.">
          <div className="space-y-2">
            {projects.slice(0, 5).map((p) => (
              <Link
                key={p.id}
                to={`/projects/${p.id}/summary`}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <FolderGit2 className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-slate-200">{p.name}</span>
                </div>
                <Badge variant="info">{p.primary_language}</Badge>
              </Link>
            ))}
          </div>
        </Card>
      )}

      <Card title="Platform Capabilities" description="What this platform can do for any uploaded or imported codebase.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-300">
          <div className="flex items-start space-x-2">
            <Sparkles className="w-4 h-4 text-blue-400 mt-0.5" />
            <span>AI-generated unit tests across 9 languages via Gemini, downloadable as source files.</span>
          </div>
          <div className="flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 mt-0.5" />
            <span>Static security analysis with Semgrep, severity scoring, and AI-authored fix suggestions.</span>
          </div>
          <div className="flex items-start space-x-2">
            <PlayCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
            <span>Sandboxed test execution with pass/fail metrics and full logs.</span>
          </div>
          <div className="flex items-start space-x-2">
            <GitPullRequest className="w-4 h-4 text-purple-400 mt-0.5" />
            <span>One-click automated GitHub pull requests for fixes and generated tests.</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
