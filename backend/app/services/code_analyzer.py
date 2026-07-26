import os
import json
import uuid
import asyncio
from typing import Dict, Any, List
from datetime import datetime
import logging

from app.schemas.analysis import AnalysisResponse, VulnerabilityResponse, AnalysisStatisticsResponse

logger = logging.getLogger(__name__)

class CodeAnalyzerService:
    """Service to handle static security analysis using Semgrep."""
    
    SCAN_TIMEOUT_SECONDS = 300  # 5 minutes max per scan

    def __init__(self):
        self.base_projects_dir = os.path.join(os.getcwd(), "data", "projects")

    async def run_semgrep_scan(self, project_id: str) -> AnalysisResponse:
        """Executes Semgrep CLI on the target project and returns standardized vulnerabilities."""
        project_path = os.path.join(self.base_projects_dir, project_id)
        
        # 1. Validation
        if not os.path.exists(project_path) or not os.path.isdir(project_path):
            return self._build_error_response(project_id, "Invalid Project: Directory does not exist.")

        analysis_id = str(uuid.uuid4())
        started_at = datetime.utcnow()

        # Check for very large projects (prevent Out Of Memory during scan)
        try:
            total_size = sum(f.stat().st_size for f in os.scandir(project_path) if f.is_file())
            if total_size > 200 * 1024 * 1024: # 200 MB
                return self._build_error_response(project_id, "Large Projects error: Project exceeds analysis size limits.")
        except Exception:
            pass
            
        try:
            # 2. Execute Semgrep async
            cmd = ["semgrep", "scan", "--json", "--config", "auto", project_path]
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )

            try:
                stdout, stderr = await asyncio.wait_for(process.communicate(), timeout=self.SCAN_TIMEOUT_SECONDS)
            except asyncio.TimeoutError:
                process.kill()
                return self._build_error_response(project_id, "Scan Timeout: Semgrep execution exceeded maximum time limit.")

            if process.returncode not in [0, 1]:  # 0 = No bugs, 1 = Bugs found, others = Error
                err_msg = stderr.decode('utf-8')[:200]
                return self._build_error_response(project_id, f"Semgrep Failure: Internal scanner error (Code {process.returncode}). {err_msg}")

            # 3. Parse JSON Results
            results_data = json.loads(stdout.decode('utf-8'))
            
            vulnerabilities = []
            langs_scanned = set()
            files_scanned = set()
            
            stats = {
                "critical": 0, "high": 0, "medium": 0, "low": 0, "total": 0
            }

            for issue in results_data.get('results', []):
                # Extract Semgrep properties
                rule_id = issue.get('check_id', 'unknown_rule')
                extra = issue.get('extra', {})
                severity_raw = extra.get('severity', 'INFO').upper()
                
                # Normalize Severity
                severity = "Low"
                if severity_raw in ['ERROR', 'CRITICAL']:
                    severity = "Critical"
                elif severity_raw == 'WARNING':
                    severity = "Medium"
                
                # Detect Category
                metadata = extra.get('metadata', {})
                category = metadata.get('category', 'security')
                if 'best-practice' in metadata.get('cwe', []) or 'best-practice' in rule_id:
                    category = "Best Practice Violations"
                elif 'performance' in rule_id.lower():
                    category = "Performance Problems"
                elif 'memory' in rule_id.lower() or 'leak' in rule_id.lower():
                    category = "Memory Issues"
                else:
                    category = category.title()

                confidence = metadata.get('confidence', 'MEDIUM').upper()
                confidence_percentage = self._confidence_to_percentage(confidence)
                risk_score = self._compute_risk_score(severity, confidence_percentage)
                
                # Paths & Lines
                file_path_raw = issue.get('path', '')
                file_path = file_path_raw.replace(project_path + os.sep, '')
                file_name = os.path.basename(file_path)
                
                lines = issue.get('start', {})
                line_number = lines.get('line', 1)
                col_number = lines.get('col', 1)
                
                # Code snippet
                code_snippet = extra.get('lines', '')

                # Track metrics
                stats[severity.lower()] += 1
                stats["total"] += 1
                files_scanned.add(file_path)
                
                # Infer language from file extension
                ext = os.path.splitext(file_name)[1].lower()
                lang = self._infer_language(ext)
                if lang: langs_scanned.add(lang)

                vulnerabilities.append(VulnerabilityResponse(
                    id=str(uuid.uuid4()),
                    analysis_id=analysis_id,
                    rule_id=rule_id,
                    bug_name=rule_id.split('.')[-1].replace('-', ' ').title(),
                    category=category,
                    severity=severity,
                    confidence_level=confidence,
                    confidence_percentage=confidence_percentage,
                    risk_score=risk_score,
                    programming_language=lang or "Unknown",
                    file_name=file_name,
                    file_path=file_path,
                    line_number=line_number,
                    column_number=col_number,
                    description=extra.get('message', 'No description provided.'),
                    code_snippet=code_snippet
                ))

            completed_at = datetime.utcnow()
            scan_time = (completed_at - started_at).total_seconds()

            statistics = AnalysisStatisticsResponse(
                project_id=project_id,
                total_bugs=stats["total"],
                critical_bugs=stats["critical"],
                high_bugs=stats["high"],
                medium_bugs=stats["medium"],
                low_bugs=stats["low"],
                languages_scanned=list(langs_scanned),
                files_scanned=len(files_scanned) or len(results_data.get('paths', {}).get('scanned', [])),
                scan_time_seconds=scan_time,
                status="completed"
            )

            return AnalysisResponse(
                id=analysis_id,
                project_id=project_id,
                status="completed",
                started_at=started_at,
                completed_at=completed_at,
                statistics=statistics,
                vulnerabilities=vulnerabilities
            )

        except Exception as e:
            logger.error(f"Analysis failed: {str(e)}")
            return self._build_error_response(project_id, f"Semgrep Failure: Unexpected error during execution. {str(e)}")
            
    def _confidence_to_percentage(self, confidence: str) -> int:
        """Translates Semgrep's textual confidence rating into a 0-100 percentage."""
        return {"HIGH": 90, "MEDIUM": 65, "LOW": 35}.get(confidence.upper(), 50)

    def _compute_risk_score(self, severity: str, confidence_percentage: int) -> int:
        """Derives a 0-100 risk score from severity weight and detection confidence."""
        severity_weight = {"Critical": 100, "High": 80, "Medium": 55, "Low": 25}.get(severity, 25)
        score = round(severity_weight * (confidence_percentage / 100.0))
        return max(0, min(100, score))

    def _infer_language(self, ext: str) -> str:
        lang_map = {
            '.py': 'Python', '.java': 'Java', '.js': 'JavaScript', '.jsx': 'JavaScript',
            '.ts': 'TypeScript', '.tsx': 'TypeScript', '.c': 'C', '.h': 'C',
            '.cpp': 'C++', '.hpp': 'C++', '.cs': 'C#', '.php': 'PHP', '.go': 'Go'
        }
        return lang_map.get(ext, None)

    def _build_error_response(self, project_id: str, error_msg: str) -> AnalysisResponse:
        return AnalysisResponse(
            id=str(uuid.uuid4()),
            project_id=project_id,
            status="failed",
            started_at=datetime.utcnow(),
            completed_at=datetime.utcnow(),
            statistics=AnalysisStatisticsResponse(
                project_id=project_id,
                total_bugs=0, critical_bugs=0, high_bugs=0, medium_bugs=0, low_bugs=0,
                languages_scanned=[], files_scanned=0, scan_time_seconds=0.0,
                status="failed", error_message=error_msg
            ),
            vulnerabilities=[]
        )
