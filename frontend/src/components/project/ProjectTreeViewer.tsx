import React, { useState } from 'react';
import { ProjectTreeNode } from '../../types';
import { Folder, FolderOpen, FileText, ChevronRight, ChevronDown } from 'lucide-react';

interface ProjectTreeViewerProps {
  nodes: ProjectTreeNode[];
}

export const ProjectTreeViewer: React.FC<ProjectTreeViewerProps> = ({ nodes }) => {
  return (
    <div className="font-mono text-sm text-slate-300">
      {nodes.map((node, i) => (
        <TreeNode key={i} node={node} />
      ))}
    </div>
  );
};

const TreeNode: React.FC<{ node: ProjectTreeNode }> = ({ node }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isDir = node.type === 'directory';

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="ml-4 border-l border-slate-700/50 pl-2">
      <div 
        className={`flex items-center space-x-2 py-1.5 px-2 rounded hover:bg-slate-800/50 cursor-pointer ${isDir ? 'text-slate-200' : 'text-slate-400'}`}
        onClick={() => isDir && setIsOpen(!isOpen)}
      >
        {isDir ? (
          isOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />
        ) : (
          <div className="w-4 h-4" />
        )}
        
        {isDir ? (
          isOpen ? <FolderOpen className="w-4 h-4 text-blue-400" /> : <Folder className="w-4 h-4 text-blue-400" />
        ) : (
          <FileText className="w-4 h-4 text-slate-500" />
        )}
        
        <span className="flex-1 truncate">{node.name}</span>
        
        {!isDir && node.size && (
          <span className="text-xs text-slate-500">{formatSize(node.size)}</span>
        )}
      </div>

      {isDir && isOpen && node.children && (
        <div className="ml-2">
          {node.children.map((child, i) => (
            <TreeNode key={i} node={child} />
          ))}
        </div>
      )}
    </div>
  );
};
