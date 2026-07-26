from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any


class ProjectBase(BaseModel):
    name: str
    repository_url: str
    default_branch: str = "main"
    primary_language: str


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    repository_url: Optional[str] = None
    default_branch: Optional[str] = None
    primary_language: Optional[str] = None


class ProjectResponse(ProjectBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProjectMetrics(BaseModel):
    total_files: int
    total_folders: int
    lines_of_code: int
    classes: int
    interfaces: int
    functions: int
    methods: int
    imports: int
    dependencies: int


class DependencyNode(BaseModel):
    name: str
    version: Optional[str] = None


class ProjectTreeNode(BaseModel):
    name: str
    type: str  # 'file' or 'directory'
    size: Optional[int] = None
    children: Optional[List['ProjectTreeNode']] = None


class ProjectSummaryResponse(BaseModel):
    id: str
    name: str
    primary_language: str
    framework: Optional[str] = None
    package_manager: Optional[str] = None
    project_type: Optional[str] = None
    metrics: ProjectMetrics
    dependencies: List[DependencyNode]
    tree: List[ProjectTreeNode]
    created_at: datetime

    class Config:
        from_attributes = True


class GitHubImportRequest(BaseModel):
    repository_url: str
    branch: str = "main"


class UploadResponse(BaseModel):
    message: str
    project_id: str
    summary: ProjectSummaryResponse
