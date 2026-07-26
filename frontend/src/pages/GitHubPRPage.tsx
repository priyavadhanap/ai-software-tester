import React, { useEffect, useState } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { githubService } from '../services/githubService';
import { projectService } from '../services/projectService';
import { CreatePRRequest, Project, PullRequest } from '../types';
import { GitPullRequest, GitMerge, ExternalLink, AlertTriangle } from 'lucide-react';

const emptyForm: CreatePRRequest = {
  project_id: 'demo-project-id',
  repository_url: '',
  title: '',
  branch_name: '',
  commit_message: '',
  file_path: '',
  file_content: '',
  body: '',
};

export const GitHubPRPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState<CreatePRRequest>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdPRs, setCreatedPRs] = useState<PullRequest[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const list = await projectService.listProjects();
        setProjects(list);
        if (list.length > 0) {
          setForm((prev) => ({
            ...prev,
            project_id: list[0].id,
            repository_url: list[0].repository_url !== 'local-upload' ? list[0].repository_url : prev.repository_url,
          }));
        }
      } catch {
        // Optional context only.
      }
    })();
  }, []);

  const updateField = (field: keyof CreatePRRequest, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const isValid =
    form.repository_url.trim() &&
    form.title.trim() &&
    form.branch_name.trim() &&
    form.commit_message.trim() &&
    form.file_path.trim() &&
    form.file_content.trim();

  const handleSubmit = async () => {
    if (!isValid) {
      setError('Repository URL, title, branch name, commit message, file path, and file content are all required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const pr = await githubService.createPullRequest(form);
      setCreatedPRs((prev) => [pr, ...prev]);
      setForm((prev) => ({ ...emptyForm, project_id: prev.project_id, repository_url: prev.repository_url }));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create the pull request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Automated GitHub Pull Requests</h2>
          <p className="text-slate-400 text-sm">Direct PR creation for AI-generated security fixes &amp; unit tests.</p>
        </div>
        <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
          {submitting ? (
            <span className="flex items-center"><LoadingSpinner size="sm" /> Creating PR...</span>
          ) : (
            <span className="flex items-center"><GitMerge className="w-4 h-4 mr-2" /> Create Automated PR</span>
          )}
        </Button>
      </div>

      <Card title="New Pull Request" description="Opens a PR from a new branch into the repository's default branch. Requires GITHUB_TOKEN configured on the backend.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Project</label>
            {projects.length > 0 ? (
              <select
                value={form.project_id}
                onChange={(e) => updateField('project_id', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={form.project_id}
                onChange={(e) => updateField('project_id', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Repository URL</label>
            <input
              type="text"
              value={form.repository_url}
              onChange={(e) => updateField('repository_url', e.target.value)}
              placeholder="https://github.com/owner/repo"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">PR Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="Fix: SQL injection in user lookup"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Branch Name</label>
            <input
              type="text"
              value={form.branch_name}
              onChange={(e) => updateField('branch_name', e.target.value)}
              placeholder="ai-fix/sql-injection-user-lookup"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Target File Path</label>
            <input
              type="text"
              value={form.file_path}
              onChange={(e) => updateField('file_path', e.target.value)}
              placeholder="src/services/user_lookup.py"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Commit Message</label>
            <input
              type="text"
              value={form.commit_message}
              onChange={(e) => updateField('commit_message', e.target.value)}
              placeholder="fix: parameterize user lookup query"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">PR Description (optional)</label>
          <input
            type="text"
            value={form.body}
            onChange={(e) => updateField('body', e.target.value)}
            placeholder="Automated fix generated by the AI Software Tester Platform."
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">File Content</label>
          <textarea
            value={form.file_content}
            onChange={(e) => updateField('file_content', e.target.value)}
            rows={10}
            placeholder="Paste the AI-generated fix or test file content to commit..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>

        {error && (
          <div className="mt-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      <Card title="Recently Created Pull Requests">
        {createdPRs.length > 0 ? (
          <div className="space-y-3">
            {createdPRs.map((pr) => (
              <a
                key={pr.id}
                href={pr.pr_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 rounded-lg bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <GitPullRequest className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-200">#{pr.pr_number} &mdash; {pr.title}</p>
                    <p className="text-xs text-slate-500">{pr.branch_name}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge variant={pr.status === 'open' ? 'success' : pr.status === 'merged' ? 'purple' : 'slate'}>
                    {pr.status}
                  </Badge>
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <GitPullRequest className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-300">No Pull Requests Yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
              Fill out the form above and click "Create Automated PR" to open your first automated pull request.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};
