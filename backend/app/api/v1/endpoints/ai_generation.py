from fastapi import APIRouter, HTTPException, Query, status

from app.schemas.test_run import AIGenerateTestRequest, AIGenerateTestResponse
from app.services.ai_engine import AIEngineService

router = APIRouter()


@router.post("/generate-tests", response_model=AIGenerateTestResponse)
async def generate_unit_tests(request: AIGenerateTestRequest):
    """Generate unit test suites using Google Gemini API across target programming languages."""
    engine = AIEngineService()
    try:
        result = await engine.generate_unit_tests(
            code_snippet=request.code_snippet,
            language=request.language,
            context_notes=request.context_notes or "",
        )
    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    return AIGenerateTestResponse(**result)


@router.post("/generate-fix")
async def generate_vulnerability_fix(
    vulnerability_id: str,
    project_id: str = Query(..., description="Project the vulnerability belongs to"),
):
    """Generate security vulnerability remediation code fix using Google Gemini API."""
    # Imported lazily to avoid a circular import between the analysis and
    # ai_generation endpoint modules at startup time.
    from app.api.v1.endpoints.analysis import IN_MEMORY_ANALYSIS_RESULTS

    analysis_result = IN_MEMORY_ANALYSIS_RESULTS.get(project_id)
    if not analysis_result:
        raise HTTPException(status_code=404, detail="No analysis results found for this project.")

    vulnerability = next(
        (v for v in analysis_result.vulnerabilities if v.id == vulnerability_id), None
    )
    if not vulnerability:
        raise HTTPException(status_code=404, detail="Vulnerability not found for this project.")

    engine = AIEngineService()
    try:
        result = await engine.generate_vulnerability_fix(
            vulnerability_details=vulnerability.model_dump(),
            code_snippet=vulnerability.code_snippet or "",
        )
    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    return {
        "vulnerability_id": vulnerability_id,
        "project_id": project_id,
        **result,
    }
