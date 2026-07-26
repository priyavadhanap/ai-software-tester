import React from 'react';
import { AnalysisStatistics } from '../../types';
import { StatCard } from '../project/StatCard';
import { Bug, AlertTriangle, AlertCircle, Info, Clock, Files } from 'lucide-react';

interface AnalysisDashboardProps {
  stats: AnalysisStatistics;
}

export const AnalysisDashboard: React.FC<AnalysisDashboardProps> = ({ stats }) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total Bugs" value={stats.total_bugs} icon={Bug} color="slate" />
        <StatCard title="Critical" value={stats.critical_bugs} icon={AlertTriangle} color="rose" />
        <StatCard title="High" value={stats.high_bugs} icon={AlertCircle} color="amber" />
        <StatCard title="Medium" value={stats.medium_bugs} icon={Info} color="blue" />
        <StatCard title="Low / Info" value={stats.low_bugs} icon={Info} color="slate" />
        <StatCard title="Files Scanned" value={stats.files_scanned} icon={Files} color="emerald" />
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
          <Clock className="w-4 h-4 text-slate-500" />
          <span>Scan Time: {stats.scan_time_seconds.toFixed(2)}s</span>
        </div>
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
          <span className="text-slate-500 font-medium">Languages Scanned:</span>
          <span className="text-blue-400 font-mono">{stats.languages_scanned.join(', ') || 'None'}</span>
        </div>
      </div>
    </div>
  );
};
