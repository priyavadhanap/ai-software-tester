export type SupportedLanguage = 
  | 'python' | 'java' | 'javascript' | 'typescript' 
  | 'c' | 'cpp' | 'csharp' | 'php' | 'go' | 'unknown';

export interface ProjectMetrics {
  total_files: number;
  total_folders: number;
  lines_of_code: number;
  classes: number;
  interfaces: number;
  functions: number;
  methods: number;
  imports: number;
  dependencies: number;
}

export interface DependencyNode {
  name: string;
  version?: string;
}

export interface ProjectTreeNode {
  name: string;
  type: 'file' | 'directory';
  size?: number;
  children?: ProjectTreeNode[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  primary_language: SupportedLanguage;
  framework?: string;
  package_manager?: string;
  project_type?: string;
  metrics: ProjectMetrics;
  dependencies: DependencyNode[];
  tree: ProjectTreeNode[];
  created_at: string;
}

export interface UploadResponse {
  message: string;
  project_id: string;
  summary: ProjectSummary;
}

export interface Project {
  id: string;
  name: string;
  repository_url: string;
  default_branch: string;
  primary_language: SupportedLanguage;
  created_at: string;
  updated_at: string;
}

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface Vulnerability {
  id: string;
  analysis_id: string;
  rule_id: string;
  bug_name: string;
  category: string;
  severity: SeverityLevel;
  confidence_level: ConfidenceLevel;
  confidence_percentage: number;
  risk_score: number;
  programming_language: string;
  file_name: string;
  file_path: string;
  line_number: number;
  column_number?: number;
  description: string;
  code_snippet?: string;
}

export interface AnalysisStatistics {
  project_id: string;
  total_bugs: number;
  critical_bugs: number;
  high_bugs: number;
  medium_bugs: number;
  low_bugs: number;
  languages_scanned: string[];
  files_scanned: number;
  scan_time_seconds: number;
  status: string;
  error_message?: string;
}

export interface Analysis {
  id: string;
  project_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  statistics?: AnalysisStatistics;
  vulnerabilities: Vulnerability[];
}

export interface TestRun {
  id: string;
  project_id: string;
  language: SupportedLanguage;
  framework: string;
  status: 'pending' | 'running' | 'passed' | 'failed';
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  execution_logs?: string;
  created_at: string;
}

export interface PullRequest {
  id: string;
  project_id: string;
  pr_number: number;
  pr_url: string;
  title: string;
  branch_name: string;
  status: 'open' | 'merged' | 'closed';
  created_at: string;
}

export interface AIGenerateTestRequest {
  project_id: string;
  language: SupportedLanguage;
  code_snippet: string;
  context_notes?: string;
}

export interface AIGenerateTestResponse {
  generated_test_code: string;
  language: string;
  framework: string;
  explanation: string;
}

export interface AIGenerateFixResponse {
  vulnerability_id: string;
  project_id: string;
  fixed_code: string;
  explanation: string;
  diff_summary: string;
}

export interface TestExecutionRequest {
  project_id: string;
  language: SupportedLanguage;
  framework?: string;
  test_code: string;
  source_code?: string;
}

export interface CreatePRRequest {
  project_id: string;
  repository_url: string;
  title: string;
  branch_name: string;
  commit_message: string;
  file_path: string;
  file_content: string;
  body?: string;
}
