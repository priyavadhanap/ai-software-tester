import React from 'react';
import { Card } from '../components/common/Card';
import { Settings as SettingsIcon } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Platform Settings</h2>
        <p className="text-slate-400 text-sm">Configure API keys, scanner rules, and platform preferences.</p>
      </div>

      <Card title="API Keys & Integrations" description="Manage credentials for external services.">
        <div className="space-y-4 text-sm text-slate-300">
          <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
            <div>
              <p className="font-semibold text-slate-200">Google Gemini API Key</p>
              <p className="text-xs text-slate-400">Used for unit test generation and security patch synthesis.</p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">Configured in .env</span>
          </div>

          <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
            <div>
              <p className="font-semibold text-slate-200">GitHub Personal Access Token</p>
              <p className="text-xs text-slate-400">Required for automated pull request creation.</p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">Configured in .env</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
