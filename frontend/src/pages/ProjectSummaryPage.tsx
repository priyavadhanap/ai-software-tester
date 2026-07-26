import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ProjectSummary } from '../types';
import { projectService } from '../services/projectService';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { StatCard } from '../components/project/StatCard';
import { ProjectTreeViewer } from '../components/project/ProjectTreeViewer';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Button } from '../components/common/Button';
import { 
  FolderTree, FileCode2, Files, Box, Package2, ArrowLeft,
  Code2, Component, BoxSelect, Network
} from 'lucide-react';

export const ProjectSummaryPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [summary, setSummary] = useState<ProjectSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (projectId) {
      loadProjectSummary(projectId);
    }
  }, [projectId]);

  const loadProjectSummary = async (id: string) => {
    try {
      setLoading(true);
      const data = await projectService.getProjectSummary(id);
      setSummary(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load project summary.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" label="Analyzing codebase..." />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="text-center space-y-4">
        <p className="text-rose-400">{error || 'Project not found.'}</p>
        <Link to="/upload">
          <Button variant="primary">Return to Upload</Button>
        </Link>
      </div>
    );
  }

  const { metrics, tree, dependencies } = summary;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <Link to="/upload" className="text-slate-500 hover:text-slate-300 transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h2 className="text-3xl font-bold text-slate-100">{summary.name}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 ml-8">
            <Badge variant="info">
              {summary.primary_language.toUpperCase()}
            </Badge>
            {summary.framework && (
              <Badge variant="emerald">{summary.framework}</Badge>
            )}
            {summary.package_manager && (
              <Badge variant="purple">{summary.package_manager}</Badge>
            )}
            <Badge variant="slate">{summary.project_type}</Badge>
          </div>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline">View Analysis Results</Button>
          <Button variant="primary">Generate Tests</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        <StatCard title="Files" value={metrics.total_files} icon={Files} color="blue" />
        <StatCard title="Folders" value={metrics.total_folders} icon={FolderTree} color="slate" />
        <StatCard title="Lines of Code" value={metrics.lines_of_code} icon={FileCode2} color="amber" />
        <StatCard title="Classes" value={metrics.classes} icon={Box} color="purple" />
        <StatCard title="Functions" value={metrics.functions + metrics.methods} icon={Code2} color="emerald" />
        <StatCard title="Interfaces" value={metrics.interfaces} icon={BoxSelect} color="blue" />
        <StatCard title="Imports" value={metrics.imports} icon={Component} color="slate" />
        <StatCard title="Dependencies" value={metrics.dependencies} icon={Network} color="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="Codebase Structure" description="Hierarchical view of the extracted project directory.">
            <div className="mt-4 max-h-[600px] overflow-y-auto bg-slate-900/50 rounded-lg border border-slate-800 p-4">
              <ProjectTreeViewer nodes={tree} />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Dependency Graph" description="Detected external packages and libraries.">
            {dependencies.length > 0 ? (
              <ul className="mt-4 space-y-2 max-h-[600px] overflow-y-auto pr-2">
                {dependencies.map((dep, idx) => (
                  <li key={idx} className="flex items-center justify-between p-2.5 rounded bg-slate-900/50 border border-slate-800/80">
                    <div className="flex items-center space-x-3">
                      <Package2 className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-200 truncate max-w-[150px]" title={dep.name}>
                        {dep.name}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-500 bg-slate-800 px-2 py-0.5 rounded">
                      {dep.version || 'latest'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 text-center py-8 bg-slate-900/30 rounded-lg border border-slate-800/50">
                <p className="text-sm text-slate-400">No dependencies detected.</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
