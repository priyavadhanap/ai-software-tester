import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'md', label }) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-10 h-10',
  };

  return (
    <div className="flex items-center justify-center space-x-3 p-4">
      <Loader2 className={`animate-spin text-blue-500 ${sizes[size]}`} />
      {label && <span className="text-sm text-slate-400 font-medium">{label}</span>}
    </div>
  );
};
