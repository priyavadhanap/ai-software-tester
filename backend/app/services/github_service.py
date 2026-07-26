import base64
import re
from typing import Any, Dict, Optional, Tuple
from urllib.parse import urlparse

import httpx

from app.core.config import settings


class GitHubService:
    """Service interface contract for GitHub API Pull Request operations."""

    API_BASE = "https://api.github.com"

    def _headers(self) -> Dict[str, str]:
        if not settings.GITHUB_TOKEN:
            raise RuntimeError(
                "GITHUB_TOKEN is not configured. Set GITHUB_TOKEN in the backend .env file."
            )
        return {
            "Authorization": f"Bearer {settings.GITHUB_TOKEN}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

    def _parse_owner_repo(self, repo_url: str) -> Tuple[str, str]:
        """Extracts (owner, repo) from a GitHub URL such as
        https://github.com/owner/repo or https://github.com/owner/repo.git"""
        parsed = urlparse(repo_url)
        path = parsed.path if parsed.netloc else repo_url
        parts = [p for p in path.strip("/").split("/") if p]
        if len(parts) < 2:
            raise ValueError(f"Could not parse owner/repo from repository URL: {repo_url}")
        owner, repo = parts[0], parts[1]
        repo = re.sub(r"\.git$", "", repo)
        return owner, repo

    async def create_pull_request(
        self,
        repo_url: str,
        branch_name: str,
        title: str,
        body: str,
        file_path: str,
        file_content: str,
        commit_message: str,
    ) -> Dict[str, Any]:
        """Creates an automated Pull Request on GitHub containing an
        AI-generated fix or unit test file:
        1. Resolve the repo's default branch HEAD sha.
        2. Create a new branch ref from that sha (idempotent if it exists).
        3. Create or update the target file on the new branch.
        4. Open a Pull Request from the new branch into the default branch.
        """
        owner, repo = self._parse_owner_repo(repo_url)
        headers = self._headers()

        async with httpx.AsyncClient(base_url=self.API_BASE, headers=headers, timeout=30.0) as client:
            # 1. Resolve default branch + latest commit sha
            repo_resp = await client.get(f"/repos/{owner}/{repo}")
            if repo_resp.status_code == 404:
                raise RuntimeError(f"GitHub repository '{owner}/{repo}' was not found or is inaccessible.")
            repo_resp.raise_for_status()
            default_branch = repo_resp.json().get("default_branch", "main")

            ref_resp = await client.get(f"/repos/{owner}/{repo}/git/ref/heads/{default_branch}")
            ref_resp.raise_for_status()
            base_sha = ref_resp.json()["object"]["sha"]

            # 2. Create the new branch (ignore "already exists" conflicts)
            create_ref_resp = await client.post(
                f"/repos/{owner}/{repo}/git/refs",
                json={"ref": f"refs/heads/{branch_name}", "sha": base_sha},
            )
            if create_ref_resp.status_code not in (201, 422):
                create_ref_resp.raise_for_status()

            # 3. Create or update the target file on the new branch
            existing_sha: Optional[str] = None
            existing_resp = await client.get(
                f"/repos/{owner}/{repo}/contents/{file_path}",
                params={"ref": branch_name},
            )
            if existing_resp.status_code == 200:
                existing_sha = existing_resp.json().get("sha")

            content_b64 = base64.b64encode(file_content.encode("utf-8")).decode("utf-8")
            put_payload: Dict[str, Any] = {
                "message": commit_message,
                "content": content_b64,
                "branch": branch_name,
            }
            if existing_sha:
                put_payload["sha"] = existing_sha

            put_resp = await client.put(f"/repos/{owner}/{repo}/contents/{file_path}", json=put_payload)
            put_resp.raise_for_status()

            # 4. Open the Pull Request
            pr_resp = await client.post(
                f"/repos/{owner}/{repo}/pulls",
                json={
                    "title": title,
                    "head": branch_name,
                    "base": default_branch,
                    "body": body or "Automated pull request created by AI Software Tester Platform.",
                },
            )
            if pr_resp.status_code == 422:
                # A PR for this branch may already exist; surface GitHub's message.
                raise RuntimeError(f"GitHub rejected the pull request: {pr_resp.json().get('message', pr_resp.text)}")
            pr_resp.raise_for_status()
            pr_data = pr_resp.json()

        return {
            "id": str(pr_data["id"]),
            "pr_number": pr_data["number"],
            "pr_url": pr_data["html_url"],
            "title": pr_data["title"],
            "branch_name": branch_name,
            "status": "open",
        }
