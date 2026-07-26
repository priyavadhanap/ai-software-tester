import io

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.services.report_generator import ReportGeneratorService

router = APIRouter()


@router.get("/{project_id}/pdf")
async def download_pdf_report(
    project_id: str,
    include_ai_content: bool = Query(True, description="Include AI-generated explanations and suggested fixes."),
    max_ai_items: int = Query(5, ge=1, le=15, description="Number of highest-risk findings to run through Gemini."),
):
    """Generate and stream a professional PDF report for a project, covering
    the executive summary, project summary, bug summary, AI explanations,
    suggested fixes, severity statistics, and an overall risk score."""
    # Imported lazily to avoid circular imports between endpoint modules at startup time.
    from app.api.v1.endpoints.projects import IN_MEMORY_PROJECTS
    from app.api.v1.endpoints.analysis import IN_MEMORY_ANALYSIS_RESULTS

    project_summary = IN_MEMORY_PROJECTS.get(project_id)
    if not project_summary:
        raise HTTPException(status_code=404, detail="Project not found. Upload or import a project first.")

    analysis = IN_MEMORY_ANALYSIS_RESULTS.get(project_id)

    generator = ReportGeneratorService()
    try:
        pdf_bytes = await generator.generate_pdf_report(
            project_summary=project_summary,
            analysis=analysis,
            include_ai_content=include_ai_content,
            max_ai_items=max_ai_items,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF report: {str(e)}")

    project_name = project_summary.get("name", "project").replace(" ", "_")
    filename = f"{project_name}_security_report.pdf"

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
