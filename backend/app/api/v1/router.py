from fastapi import APIRouter
from app.api.v1.endpoints import health, projects, analysis, ai_generation, test_runner, github, reports

api_router = APIRouter()

api_router.include_router(health.router, tags=["Health"])
api_router.include_router(projects.router, prefix="/projects", tags=["Projects"])
api_router.include_router(analysis.router, prefix="/analysis", tags=["Security Analysis"])
api_router.include_router(ai_generation.router, prefix="/ai", tags=["Gemini AI Engine"])
api_router.include_router(test_runner.router, prefix="/test-runner", tags=["Test Execution Engine"])
api_router.include_router(github.router, prefix="/github", tags=["GitHub Integration"])
api_router.include_router(reports.router, prefix="/reports", tags=["PDF Reports"])
