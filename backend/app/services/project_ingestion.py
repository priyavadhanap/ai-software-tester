import os
import re
import shutil
import zipfile
import uuid
from typing import Dict, Any
from urllib.parse import urlparse

import httpx
from fastapi import UploadFile, HTTPException

from app.core.config import settings
from app.services.code_parser import CodeParserService


class ProjectIngestionService:
    """Service to handle secure project uploads, extraction, and validation,
    whether the source is a directly uploaded ZIP or an imported GitHub
    repository."""

    MAX_UPLOAD_SIZE = 50 * 1024 * 1024  # 50 MB
    BASE_PROJECTS_DIR = os.path.join(os.getcwd(), "data", "projects")
    IGNORED_DIRS = {'node_modules', 'venv', '__pycache__', '.git', 'build', 'dist', 'bin', 'obj', '.idea', '.vscode'}

    def __init__(self):
        os.makedirs(self.BASE_PROJECTS_DIR, exist_ok=True)

    async def ingest_zip(self, file: UploadFile) -> Dict[str, Any]:
        """Validates, extracts, and analyzes an uploaded ZIP project."""

        # 1. Validation: File extension
        if not file.filename.lower().endswith('.zip'):
            raise HTTPException(status_code=400, detail="Invalid file format. Only .zip files are supported.")

        # 2. Validation: Size check (read into memory to check size)
        file_bytes = await file.read()
        if len(file_bytes) > self.MAX_UPLOAD_SIZE:
            raise HTTPException(status_code=400, detail=f"Upload size limit exceeded. Max size is {self.MAX_UPLOAD_SIZE // (1024*1024)}MB.")
        if len(file_bytes) == 0:
            raise HTTPException(status_code=400, detail="Empty project uploaded.")

        project_name = file.filename.replace('.zip', '')
        return self._process_zip_bytes(file_bytes, project_name, strip_root_dir=False)

    async def ingest_github_repo(self, repository_url: str, branch: str = "main") -> Dict[str, Any]:
        """Downloads a GitHub repository as a zipball via the GitHub REST API
        and runs it through the same secure extraction + analysis pipeline
        used for direct ZIP uploads."""
        owner, repo = self._parse_owner_repo(repository_url)

        headers = {"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}
        if settings.GITHUB_TOKEN:
            headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}/zipball/{branch}",
                headers=headers,
                follow_redirects=True,
            )
        if resp.status_code == 404:
            raise HTTPException(
                status_code=404,
                detail=f"GitHub repository '{owner}/{repo}' (branch '{branch}') was not found or is inaccessible.",
            )
        if resp.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail=f"Failed to download repository from GitHub (status {resp.status_code}).",
            )

        file_bytes = resp.content
        if len(file_bytes) > self.MAX_UPLOAD_SIZE:
            raise HTTPException(status_code=400, detail=f"Repository exceeds import size limit of {self.MAX_UPLOAD_SIZE // (1024*1024)}MB.")

        # GitHub zipballs wrap all content in a single top-level
        # "{owner}-{repo}-{sha}/" directory; strip it so the project tree
        # mirrors the repository root.
        return self._process_zip_bytes(file_bytes, repo, strip_root_dir=True)

    def _parse_owner_repo(self, repository_url: str):
        parsed = urlparse(repository_url)
        path = parsed.path if parsed.netloc else repository_url
        parts = [p for p in path.strip("/").split("/") if p]
        if len(parts) < 2:
            raise HTTPException(status_code=400, detail=f"Could not parse owner/repo from repository URL: {repository_url}")
        owner, repo = parts[0], parts[1]
        repo = re.sub(r"\.git$", "", repo)
        return owner, repo

    def _process_zip_bytes(self, file_bytes: bytes, project_name: str, strip_root_dir: bool) -> Dict[str, Any]:
        """Shared secure-extraction + static-parsing pipeline used by both
        direct ZIP uploads and GitHub repository imports."""
        project_id = str(uuid.uuid4())
        project_dir = os.path.join(self.BASE_PROJECTS_DIR, project_id)
        zip_path = os.path.join(self.BASE_PROJECTS_DIR, f"{project_id}.zip")

        try:
            with open(zip_path, "wb") as f:
                f.write(file_bytes)

            os.makedirs(project_dir, exist_ok=True)
            try:
                with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                    root_prefix = None
                    if strip_root_dir:
                        # Determine the single top-level directory GitHub wraps everything in.
                        top_level_dirs = {m.split('/')[0] for m in zip_ref.namelist() if '/' in m}
                        if len(top_level_dirs) == 1:
                            root_prefix = next(iter(top_level_dirs)) + '/'

                    # Prevent ZipSlip vulnerability by validating paths
                    for member in zip_ref.namelist():
                        if '..' in member or member.startswith('/'):
                            raise HTTPException(status_code=400, detail="Corrupted or malicious ZIP file detected (ZipSlip attempt).")

                        relative_member = member
                        if root_prefix and member.startswith(root_prefix):
                            relative_member = member[len(root_prefix):]
                        if not relative_member:
                            continue

                        parts = relative_member.split('/')
                        if any(ignored in parts for ignored in self.IGNORED_DIRS):
                            continue

                        target_path = os.path.join(project_dir, relative_member)
                        if member.endswith('/'):
                            os.makedirs(target_path, exist_ok=True)
                            continue

                        os.makedirs(os.path.dirname(target_path), exist_ok=True)
                        with zip_ref.open(member) as source, open(target_path, "wb") as target:
                            shutil.copyfileobj(source, target)
            except zipfile.BadZipFile:
                raise HTTPException(status_code=400, detail="Corrupted ZIP file. Could not extract contents.")

            # Analyze Codebase
            parser = CodeParserService(project_dir)
            analysis_result = parser.parse()

            if analysis_result["metrics"].total_files == 0:
                raise HTTPException(status_code=400, detail="Empty project or no supported source files found after extraction.")

            if analysis_result["primary_language"] == "unknown":
                raise HTTPException(status_code=400, detail="Unsupported language. Could not detect any valid source code files.")

            analysis_result["id"] = project_id
            analysis_result["name"] = project_name

            return analysis_result

        finally:
            if os.path.exists(zip_path):
                os.remove(zip_path)
