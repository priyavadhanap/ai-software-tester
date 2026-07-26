from fastapi import APIRouter, Depends, HTTPException, status
from typing import Dict, Any, List

from app.schemas.analysis import AnalysisTriggerRequest, AnalysisResponse, AnalysisStatisticsResponse, VulnerabilityResponse
from app.services.code_analyzer import CodeAnalyzerService

router = APIRouter()

# In-memory storage for Module 3 (Before Database integration)
IN_MEMORY_ANALYSIS_RESULTS: Dict[str, AnalysisResponse] = {}


@router.post("/scan", response_model=AnalysisResponse, status_code=status.HTTP_201_CREATED)
async def trigger_security_scan(request: AnalysisTriggerRequest):
    """Trigger static security analysis scan using Semgrep CLI."""
    analyzer = CodeAnalyzerService()
    
    # Run analysis (handles timeouts, huge payloads internally)
    analysis_result = await analyzer.run_semgrep_scan(request.project_id)
    
    if analysis_result.status == "failed":
        # Keep result available but return 400 for explicit failures (e.g. invalid project)
        IN_MEMORY_ANALYSIS_RESULTS[analysis_result.project_id] = analysis_result
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=analysis_result.statistics.error_message
        )
    
    # Store results
    IN_MEMORY_ANALYSIS_RESULTS[analysis_result.project_id] = analysis_result
    
    return analysis_result


@router.get("/results/{project_id}", response_model=List[VulnerabilityResponse])
async def get_analysis_results(project_id: str):
    """Retrieve all detailed vulnerabilities/bugs for a specific project."""
    if project_id not in IN_MEMORY_ANALYSIS_RESULTS:
        raise HTTPException(status_code=404, detail="No analysis results found for this project.")
    
    return IN_MEMORY_ANALYSIS_RESULTS[project_id].vulnerabilities


@router.get("/statistics/{project_id}", response_model=AnalysisStatisticsResponse)
async def get_analysis_statistics(project_id: str):
    """Retrieve high-level statistics for a scanned project."""
    if project_id not in IN_MEMORY_ANALYSIS_RESULTS:
        raise HTTPException(status_code=404, detail="No analysis statistics found for this project.")
    
    return IN_MEMORY_ANALYSIS_RESULTS[project_id].statistics
