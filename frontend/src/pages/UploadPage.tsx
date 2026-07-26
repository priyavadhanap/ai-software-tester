import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { projectService } from '../services/projectService';
import { UploadCloud, Github, FileArchive, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [githubUrl, setGithubUrl] = useState('');
  
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError(null);
    if (!selectedFile.name.toLowerCase().endsWith('.zip')) {
      setError('Only .zip files are supported.');
      return;
    }
    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('File size exceeds the 50MB limit.');
      return;
    }
    setFile(selectedFile);
  };

  const handleUploadZip = async () => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    try {
      const response = await projectService.uploadZip(file, (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
        setProgress(percentCompleted);
      });
      // Navigate to summary page on success
      navigate(`/projects/${response.project_id}/summary`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'An error occurred during upload.');
      setIsUploading(false);
      setProgress(0);
    }
  };

  const handleGithubImport = async () => {
    if (!githubUrl) return;
    setIsUploading(true);
    setError(null);
    try {
      await projectService.importGithub(githubUrl);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'GitHub import failed.');
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-100">Upload Project</h2>
        <p className="text-slate-400 mt-2">Upload your codebase securely for AI analysis, test generation, and bug detection.</p>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* ZIP Upload Section */}
        <Card title="Upload ZIP Archive" description="Upload a .zip containing your source code.">
          <div 
            className={`mt-4 border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer
              ${isDragging ? 'border-blue-500 bg-blue-500/5' : 'border-slate-700 hover:border-slate-500 bg-slate-900/50'}
              ${file ? 'border-emerald-500/50 bg-emerald-500/5' : ''}
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isUploading && fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              accept=".zip" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileSelect}
              disabled={isUploading}
            />
            
            {file ? (
              <div className="flex flex-col items-center space-y-3">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <p className="text-sm font-medium text-slate-200">{file.name}</p>
                <p className="text-xs text-slate-400">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-3">
                <div className="p-3 bg-blue-500/10 text-blue-400 rounded-full">
                  <FileArchive className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">Click to browse or drag and drop</p>
                  <p className="text-xs text-slate-400 mt-1">Maximum file size 50MB</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col space-y-4">
            {isUploading && progress > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Uploading & Analyzing...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
            
            <Button 
              variant="primary" 
              className="w-full" 
              disabled={!file || isUploading}
              onClick={handleUploadZip}
            >
              {isUploading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
              ) : (
                <><UploadCloud className="w-4 h-4 mr-2" /> Upload and Analyze</>
              )}
            </Button>
          </div>
        </Card>

        {/* GitHub Import Section */}
        <Card title="Import from GitHub" description="Connect directly to a public GitHub repository.">
          <div className="mt-4 space-y-4">
            <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 flex items-center justify-center py-10">
              <Github className="w-16 h-16 text-slate-600" />
            </div>
            
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Repository URL</label>
              <input 
                type="text" 
                placeholder="https://github.com/username/repository" 
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                disabled={isUploading}
              />
            </div>
            
            <Button 
              variant="secondary" 
              className="w-full"
              disabled={!githubUrl || isUploading}
              onClick={handleGithubImport}
            >
              <Github className="w-4 h-4 mr-2" />
              Import Repository
            </Button>
            
            <p className="text-xs text-center text-slate-500 mt-2">
              Note: GitHub import logic is deferred to Module 10.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
