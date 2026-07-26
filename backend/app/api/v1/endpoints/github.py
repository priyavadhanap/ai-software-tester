import uuid
from datetime import datetime
from typing import Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.github import CreatePRRequest, PullRequestResponse
from app.services.github_service import GitHubService

router = APIRouter()

# In-memory storage for Step 6 (consistent with the other in-memory modules
# pending full DB wiring across the platform).
IN_MEMORY_PULL_REQUESTS: Dict[str, PullRequestResponse] = {}


@router.post("/create-pr", response_model=PullRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_github_pull_request(request: CreatePRRequest, db: AsyncSession = Depends(get_db)):
    """Create an automated GitHub Pull Request with generated tests or security patches.
    This never merges the PR automatically -- it is left open for human review."""
    github_service = GitHubService()
    try:
        result = await github_service.create_pull_request(
            repo_url=request.repository_url,
            branch_name=request.branch_name,
            title=request.title,
            body=request.body or "",
            file_path=request.file_path,
            file_content=request.file_content,
            commit_message=request.commit_message,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    pull_request = PullRequestResponse(
        id=result["id"],
        project_id=request.project_id,
        pr_number=result["pr_number"],
        pr_url=result["pr_url"],
        title=result["title"],
        branch_name=result["branch_name"],
        status=result["status"],
        created_at=datetime.utcnow(),
    )
    IN_MEMORY_PULL_REQUESTS[pull_request.id] = pull_request
    return pull_request
