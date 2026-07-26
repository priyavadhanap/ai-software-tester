from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any
from datetime import datetime
from app.core.database import get_db
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate, UploadResponse, GitHubImportRequest, ProjectSummaryResponse
from app.services.project_ingestion import ProjectIngestionService

router = APIRouter()

# In-memory storage for Module 2 (Before Module 3 DB models are fully integrated)
IN_MEMORY_PROJECTS: Dict[str, Any] = {}


@router.get("/", response_model=List[ProjectResponse])
async def list_projects(db: AsyncSession = Depends(get_db)):
    """List all registered software projects (uploaded ZIPs and GitHub imports)."""
    projects: List[ProjectResponse] = []
    for project_id, data in IN_MEMORY_PROJECTS.items():
        created_at = data.get("created_at", datetime.utcnow())
        projects.append(
            ProjectResponse(
                id=project_id,
                name=data.get("name", "Unnamed Project"),
                repository_url=data.get("repository_url", "local-upload"),
                default_branch=data.get("default_branch", "main"),
                primary_language=data.get("primary_language", "unknown"),
                created_at=created_at,
                updated_at=data.get("updated_at", created_at),
            )
        )
    # Most recently created projects first
    projects.sort(key=lambda p: p.created_at, reverse=True)
    return projects


@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_project(file: UploadFile = File(...)):
    """Upload a ZIP project, extract, analyze, and return the structural summary."""
    ingestion_service = ProjectIngestionService()
    analysis_result = await ingestion_service.ingest_zip(file)
    
    # Store in memory temporarily for Module 2
    analysis_result["created_at"] = datetime.utcnow()
    analysis_result["updated_at"] = analysis_result["created_at"]
    analysis_result["repository_url"] = "local-upload"
    analysis_result["default_branch"] = "main"
    IN_MEMORY_PROJECTS[analysis_result["id"]] = analysis_result

    return UploadResponse(
        message="Project successfully uploaded and analyzed.",
        project_id=analysis_result["id"],
        summary=ProjectSummaryResponse(**analysis_result)
    )


@router.post("/github-import", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def github_import(request: GitHubImportRequest):
    """Import a GitHub repository, extract, analyze, and return the structural summary."""
    ingestion_service = ProjectIngestionService()
    analysis_result = await ingestion_service.ingest_github_repo(
        repository_url=request.repository_url,
        branch=request.branch,
    )

    analysis_result["created_at"] = datetime.utcnow()
    analysis_result["updated_at"] = analysis_result["created_at"]
    analysis_result["repository_url"] = request.repository_url
    analysis_result["default_branch"] = request.branch
    IN_MEMORY_PROJECTS[analysis_result["id"]] = analysis_result

    return UploadResponse(
        message="GitHub repository successfully imported and analyzed.",
        project_id=analysis_result["id"],
        summary=ProjectSummaryResponse(**analysis_result)
    )


@router.get("/{project_id}/summary", response_model=ProjectSummaryResponse)
async def get_project_summary(project_id: str):
    """Fetch project metadata, metrics, dependency graph, and tree structure by project ID."""
    if project_id not in IN_MEMORY_PROJECTS:
        raise HTTPException(status_code=404, detail="Project not found.")
    
    return ProjectSummaryResponse(**IN_MEMORY_PROJECTS[project_id])
