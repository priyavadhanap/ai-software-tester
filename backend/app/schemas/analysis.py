from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any


class VulnerabilityBase(BaseModel):
    rule_id: str
    bug_name: str
    category: str
    severity: str  # Critical, High, Medium, Low, Info
    confidence_level: str  # High, Medium, Low
    confidence_percentage: int = 0  # 0-100, derived from confidence_level
    risk_score: int = 0  # 0-100, derived from severity + confidence
    programming_language: str
    file_name: str
    file_path: str
    line_number: int
    column_number: Optional[int] = None
    description: str
    code_snippet: Optional[str] = None


class VulnerabilityResponse(VulnerabilityBase):
    id: str  # Bug ID
    analysis_id: str

    class Config:
        from_attributes = True


class AnalysisTriggerRequest(BaseModel):
    project_id: str
    scanner_type: str = "semgrep"


class AnalysisStatisticsResponse(BaseModel):
    project_id: str
    total_bugs: int
    critical_bugs: int
    high_bugs: int
    medium_bugs: int
    low_bugs: int
    languages_scanned: List[str]
    files_scanned: int
    scan_time_seconds: float
    status: str
    error_message: Optional[str] = None


class AnalysisResponse(BaseModel):
    id: str
    project_id: str
    status: str  # pending, running, completed, failed
    started_at: datetime
    completed_at: Optional[datetime] = None
    statistics: Optional[AnalysisStatisticsResponse] = None
    vulnerabilities: List[VulnerabilityResponse] = []

    class Config:
        from_attributes = True
