import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderGit2, 
  ShieldAlert, 
  PlayCircle, 
  GitPullRequest, 
  Settings 
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/upload', label: 'Upload Project', icon: FolderGit2 },
    { to: '/analysis', label: 'Security Analysis', icon: ShieldAlert },
    { to: '/test-runner', label: 'Test Runner', icon: PlayCircle },
    { to: '/github-pr', label: 'Pull Requests', icon: GitPullRequest },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-900/60 border-r border-slate-800 flex flex-col justify-between py-6 px-4">
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 text-xs text-slate-400">
        <p className="font-semibold text-slate-300 mb-1">Supported Engines</p>
        <p>• Python, Java, JS, TS</p>
        <p>• C, C++, C#, PHP, Go</p>
      </div>
    </aside>
  );
};
