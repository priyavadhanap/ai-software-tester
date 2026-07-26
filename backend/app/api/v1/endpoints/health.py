from fastapi import APIRouter
from typing import Dict, Any

router = APIRouter()


@router.get("/health", response_model=Dict[str, Any], status_code=200)
async def get_health_status():
    """Health check endpoint to verify system availability."""
    return {
        "status": "healthy",
        "service": "AI Software Tester API",
        "supported_languages": [
            "python", "java", "javascript", "typescript", "c", "cpp", "csharp", "php", "go"
        ],
        "scanners": ["semgrep", "bandit"],
        "ai_engine": "Gemini API",
    }
