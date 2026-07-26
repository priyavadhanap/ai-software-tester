import React, { useEffect, useState } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { aiService } from '../services/aiService';
import { testRunnerService } from '../services/testRunnerService';
import { projectService } from '../services/projectService';
import { Project, SupportedLanguage, TestRun } from '../types';
import { Cpu, Sparkles, Download, Play, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

const LANGUAGES: { value: SupportedLanguage; label: string; extension: string }[] = [
  { value: 'python', label: 'Python', extension: 'py' },
  { value: 'java', label: 'Java', extension: 'java' },
  { value: 'javascript', label: 'JavaScript', extension: 'js' },
  { value: 'typescript', label: 'TypeScript', extension: 'ts' },
  { value: 'c', label: 'C', extension: 'c' },
  { value: 'cpp', label: 'C++', extension: 'cpp' },
  { value: 'csharp', label: 'C#', extension: 'cs' },
  { value: 'php', label: 'PHP', extension: 'php' },
  { value: 'go', label: 'Go', extension: 'go' },
];

export const TestRunnerPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('demo-project-id');

  const [language, setLanguage] = useState<SupportedLanguage>('python');
  const [sourceCode, setSourceCode] = useState('');
  const [contextNotes, setContextNotes] = useState('');

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generatedCode, setGeneratedCode] = useState('');
  const [framework, setFramework] = useState('');
  const [explanation, setExplanation] = useState('');

  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [testRun, setTestRun] = useState<TestRun | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await projectService.listProjects();
        setProjects(list);
        if (list.length > 0) {
          setProjectId(list[0].id);
          setLanguage((list[0].primary_language as SupportedLanguage) || 'python');
        }
      } catch {
        // Projects list is optional context here; the manual project ID field still works.
      }
    })();
  }, []);

  const handleGenerate = async () => {
    if (!sourceCode.trim()) {
      setGenerateError('Paste the source code you want tests generated for.');
      return;
    }
    setGenerating(true);
    setGenerateError(null);
    setTestRun(null);
    setRunError(null);
    try {
      const result = await aiService.generateTests({
        project_id: projectId,
        language,
        code_snippet: sourceCode,
        context_notes: contextNotes || undefined,
      });
      setGeneratedCode(result.generated_test_code);
      setFramework(result.framework);
      setExplanation(result.explanation);
    } catch (err: any) {
      setGenerateError(
        err.response?.data?.detail || 'AI test generation failed. Make sure GEMINI_API_KEY is configured on the backend.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedCode) return;
    const ext = LANGUAGES.find((l) => l.value === language)?.extension || 'txt';
    const blob = new Blob([generatedCode], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `generated_test.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleRun = async () => {
    if (!generatedCode.trim()) {
      setRunError('Generate a test suite first, or paste test code to execute.');
      return;
    }
    setRunning(true);
    setRunError(null);
    try {
      const result = await testRunnerService.executeTests({
        project_id: projectId,
        language,
        framework,
        test_code: generatedCode,
        source_code: sourceCode,
      });
      setTestRun(result);
    } catch (err: any) {
      setRunError(err.response?.data?.detail || 'Test execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const statusBadgeVariant = (status: string) => {
    switch (status) {
      case 'passed':
        return 'success';
      case 'failed':
        return 'critical';
      default:
        return 'warning';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Multi-Language Test Execution Engine</h2>
          <p className="text-slate-400 text-sm">Automated test generation (Gemini AI) and sandboxed execution runner.</p>
        </div>
        <Button variant="primary" onClick={handleGenerate} disabled={generating}>
          {generating ? (
            <span className="flex items-center"><LoadingSpinner size="sm" /> Generating...</span>
          ) : (
            <span className="flex items-center"><Sparkles className="w-4 h-4 mr-2" /> Generate Tests</span>
          )}
        </Button>
      </div>

      <Card title="1. Source Code &amp; Target Language" description="Paste the code under test and choose the language/testing framework.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Project</label>
            {projects.length > 0 ? (
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                placeholder="project_id"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Context Notes (optional)</label>
            <input
              type="text"
              value={contextNotes}
              onChange={(e) => setContextNotes(e.target.value)}
              placeholder="e.g. focus on null-input edge cases"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>
        </div>

        <label className="block text-xs font-semibold text-slate-400 mb-1.5">Source Code</label>
        <textarea
          value={sourceCode}
          onChange={(e) => setSourceCode(e.target.value)}
          rows={10}
          placeholder="Paste the function or class you want unit tests generated for..."
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
        />

        {generateError && (
          <div className="mt-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{generateError}</span>
          </div>
        )}
      </Card>

      {generating && (
        <Card className="py-16 flex flex-col items-center justify-center space-y-4">
          <LoadingSpinner size="lg" />
          <p className="text-slate-400">Gemini is generating your {LANGUAGES.find((l) => l.value === language)?.label} test suite...</p>
        </Card>
      )}

      {!generating && generatedCode && (
        <Card
          title="2. Generated Test Suite"
          description={`Framework: ${framework}`}
        >
          <div className="flex items-center justify-between mb-3">
            <Badge variant="info">{framework}</Badge>
            <div className="flex space-x-2">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" /> Download Test File
              </Button>
              <Button variant="primary" size="sm" onClick={handleRun} disabled={running}>
                {running ? (
                  <span className="flex items-center"><LoadingSpinner size="sm" /> Running...</span>
                ) : (
                  <span className="flex items-center"><Play className="w-4 h-4 mr-2" /> Run Tests</span>
                )}
              </Button>
            </div>
          </div>

          {explanation && (
            <p className="text-sm text-slate-400 mb-3 bg-slate-900/50 border border-slate-800 rounded-lg p-3">
              {explanation}
            </p>
          )}

          <div className="rounded-lg bg-slate-950 border border-slate-800 overflow-hidden">
            <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-96">
              <code>{generatedCode}</code>
            </pre>
          </div>

          {runError && (
            <div className="mt-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
              {runError}
            </div>
          )}
        </Card>
      )}

      {testRun && (
        <Card title="3. Execution Results">
          <div className="flex items-center space-x-3 mb-4">
            <Badge variant={statusBadgeVariant(testRun.status) as any}>{testRun.status.toUpperCase()}</Badge>
            <span className="text-sm text-slate-400">{testRun.framework} &middot; {testRun.language}</span>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-slate-100">{testRun.total_tests}</p>
              <p className="text-xs text-slate-400 mt-1">Total Tests</p>
            </div>
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 mr-1.5" />{testRun.passed_tests}
              </p>
              <p className="text-xs text-slate-400 mt-1">Passed</p>
            </div>
            <div className="bg-rose-500/5 border border-rose-500/20 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-rose-400 flex items-center justify-center">
                <XCircle className="w-5 h-5 mr-1.5" />{testRun.failed_tests}
              </p>
              <p className="text-xs text-slate-400 mt-1">Failed</p>
            </div>
          </div>

          {testRun.execution_logs && (
            <div>
              <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Execution Logs</h5>
              <div className="rounded-lg bg-slate-950 border border-slate-800 overflow-hidden">
                <pre className="p-4 text-xs font-mono text-slate-400 overflow-x-auto max-h-72 whitespace-pre-wrap">
                  {testRun.execution_logs}
                </pre>
              </div>
            </div>
          )}
        </Card>
      )}

      {!generating && !generatedCode && (
        <Card>
          <div className="text-center py-12">
            <Cpu className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-300">Supported Languages: 9</h3>
            <p className="text-sm text-slate-500 max-w-lg mx-auto mt-1">
              Python, Java, JavaScript, TypeScript, C, C++, C#, PHP, and Go are all supported for AI test
              generation and sandboxed execution. Paste source code above and click "Generate Tests" to begin.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};
