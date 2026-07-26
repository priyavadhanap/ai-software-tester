import React, { useState, useEffect } from 'react';
import { AnalysisDashboard } from '../components/analysis/AnalysisDashboard';
import { VulnerabilityCard } from '../components/analysis/VulnerabilityCard';
import { analysisService } from '../services/analysisService';
import { projectService } from '../services/projectService';
import { reportService } from '../services/reportService';
import { Analysis, Project, Vulnerability } from '../types';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Search, Filter, ShieldCheck, Play, FileDown } from 'lucide-react';

export const AnalysisPage: React.FC = () => {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('demo-project-id');
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    (async () => {
      try {
        const list = await projectService.listProjects();
        setProjects(list);
        if (list.length > 0) {
          setProjectId(list[0].id);
        }
      } catch {
        // Project selector is optional context; the scan still runs against whatever ID is set.
      }
    })();
  }, []);

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await analysisService.scanProject(projectId);
      setAnalysis(data);
      setVulnerabilities(data.vulnerabilities);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Analysis scan failed.');
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = async () => {
    setDownloadingReport(true);
    setReportError(null);
    try {
      const projectName = projects.find((p) => p.id === projectId)?.name;
      await reportService.downloadPdfReport(projectId, projectName);
    } catch (err: any) {
      setReportError(err.response?.data?.detail || 'Failed to generate the PDF report.');
    } finally {
      setDownloadingReport(false);
    }
  };

  const filteredVulnerabilities = vulnerabilities.filter(vuln => {
    const matchesSearch = vuln.bug_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          vuln.rule_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          vuln.file_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = severityFilter === 'All' || vuln.severity.toLowerCase() === severityFilter.toLowerCase();
    const matchesCategory = categoryFilter === 'All' || vuln.category.toLowerCase() === categoryFilter.toLowerCase();
    
    return matchesSearch && matchesSeverity && matchesCategory;
  });

  const uniqueCategories = ['All', ...Array.from(new Set(vulnerabilities.map(v => v.category)))];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-100">Bug Detection & Analysis</h2>
          <p className="text-slate-400 mt-2">Powered by Semgrep AI integration.</p>
        </div>
        <div className="flex items-center space-x-3">
          {projects.length > 0 && (
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <Button
            variant="outline"
            onClick={downloadReport}
            disabled={downloadingReport}
            title="Download PDF Report"
          >
            {downloadingReport ? (
              <span className="flex items-center"><LoadingSpinner size="sm" /> Building PDF...</span>
            ) : (
              <span className="flex items-center"><FileDown className="w-4 h-4 mr-2" /> Download PDF Report</span>
            )}
          </Button>
          <Button variant="primary" onClick={runAnalysis} disabled={loading}>
            {loading ? (
              <span className="flex items-center"><LoadingSpinner size="sm" /> Scanning...</span>
            ) : (
              <span className="flex items-center"><Play className="w-4 h-4 mr-2" /> Run New Scan</span>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {reportError && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg">
          {reportError}
        </div>
      )}

      {loading && (
        <Card className="py-20 flex flex-col items-center justify-center space-y-4">
          <LoadingSpinner size="lg" />
          <p className="text-slate-400">Executing deep static analysis across all files...</p>
        </Card>
      )}

      {analysis && analysis.statistics && !loading && (
        <>
          <AnalysisDashboard stats={analysis.statistics} />

          <Card title="Bug Report Details" className="mt-8">
            <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4 mb-6 pt-2">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  placeholder="Search by bug name, file, or rule ID..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
                  <Filter className="w-4 h-4 text-slate-500" />
                  <select 
                    value={severityFilter} 
                    onChange={(e) => setSeverityFilter(e.target.value)}
                    className="bg-transparent text-sm text-slate-300 focus:outline-none"
                  >
                    <option value="All">All Severities</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
                  <Filter className="w-4 h-4 text-slate-500" />
                  <select 
                    value={categoryFilter} 
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="bg-transparent text-sm text-slate-300 focus:outline-none max-w-[150px]"
                  >
                    {uniqueCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {filteredVulnerabilities.length > 0 ? (
                filteredVulnerabilities.map(vuln => (
                  <VulnerabilityCard key={vuln.id} vuln={vuln} />
                ))
              ) : (
                <div className="text-center py-12 border border-slate-800/50 rounded-xl bg-slate-900/20">
                  <ShieldCheck className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-slate-300">No Bugs Found</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Try adjusting your filters or run a new scan.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </>
      )}

      {!analysis && !loading && !error && (
        <Card className="py-20 text-center">
          <ShieldCheck className="w-16 h-16 text-slate-700 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-slate-300">Ready for Analysis</h3>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Click 'Run New Scan' to analyze the codebase for logic bugs, memory issues, security misconfigurations, and performance problems.
          </p>
        </Card>
      )}
    </div>
  );
};
