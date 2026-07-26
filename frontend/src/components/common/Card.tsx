import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, description }) => {
  return (
    <div className={`glass-panel rounded-xl p-6 shadow-xl border border-slate-800/80 ${className}`}>
      {(title || description) && (
        <div className="mb-4 pb-3 border-b border-slate-800">
          {title && <h3 className="text-lg font-semibold text-slate-100">{title}</h3>}
          {description && <p className="text-sm text-slate-400 mt-1">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
};
