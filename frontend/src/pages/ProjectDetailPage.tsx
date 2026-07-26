import React from 'react';
import { useParams } from 'react-router-dom';
import { Card } from '../components/common/Card';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Project Details</h2>
        <p className="text-slate-400 text-sm">Repository ID: {projectId}</p>
      </div>

      <Card title="Repository Overview">
        <p className="text-sm text-slate-400">Project details and scan history will load here after Step 2.</p>
      </Card>
    </div>
  );
};
