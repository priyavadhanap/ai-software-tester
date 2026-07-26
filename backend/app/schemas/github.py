from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class CreatePRRequest(BaseModel):
    project_id: str
    repository_url: str
    title: str
    branch_name: str
    commit_message: str
    file_path: str
    file_content: str
    body: Optional[str] = None


class PullRequestResponse(BaseModel):
    id: str
    project_id: str
    pr_number: int
    pr_url: str
    title: str
    branch_name: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
