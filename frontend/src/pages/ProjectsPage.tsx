import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { projectService } from '../services/projectService';
import { Project } from '../types';
import { Plus, FolderGit2, ArrowUpRight } from 'lucide-react';

export const ProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectService.listProjects();
      setProjects(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Project Repositories</h2>
          <p className="text-slate-400 text-sm">Manage codebases registered for AI testing &amp; static analysis.</p>
        </div>
        <Link to="/upload">
          <Button variant="primary">
            <Plus className="w-4 h-4 mr-2" />
            Add Project
          </Button>
        </Link>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="py-16 flex justify-center">
          <LoadingSpinner size="lg" label="Loading projects..." />
        </Card>
      ) : projects.length > 0 ? (
        <Card>
          <div className="space-y-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}/summary`}
                className="flex items-center justify-between p-4 rounded-lg bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <FolderGit2 className="w-5 h-5 text-blue-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-200">{project.name}</p>
                    <p className="text-xs text-slate-500">{project.repository_url}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge variant="info">{project.primary_language}</Badge>
                  <ArrowUpRight className="w-4 h-4 text-slate-500" />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <div className="text-center py-12">
            <FolderGit2 className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-300">No Projects Configured</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
              Upload a ZIP archive or import a GitHub repository to register your first project.
            </p>
            <Link to="/upload">
              <Button variant="primary" className="mt-4">
                <Plus className="w-4 h-4 mr-2" />
                Upload a Project
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
};
