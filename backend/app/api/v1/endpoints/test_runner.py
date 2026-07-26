import uuid
from datetime import datetime
from typing import Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.test_run import TestExecutionRequest, TestRunResponse
from app.services.test_executor import TestExecutorService

router = APIRouter()

# In-memory storage for Step 5 (consistent with Analysis/Projects modules,
# which are also in-memory pending full DB wiring across the platform).
IN_MEMORY_TEST_RUNS: Dict[str, TestRunResponse] = {}


@router.post("/execute", response_model=TestRunResponse, status_code=status.HTTP_202_ACCEPTED)
async def execute_test_suite(request: TestExecutionRequest, db: AsyncSession = Depends(get_db)):
    """Execute test suites across 9 languages in a sandboxed test runner."""
    if not request.test_code or not request.test_code.strip():
        raise HTTPException(status_code=400, detail="test_code is required to execute a test run.")

    executor = TestExecutorService()
    try:
        result = await executor.execute_tests(
            language=request.language,
            test_code=request.test_code,
            source_code=request.source_code or "",
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    test_run = TestRunResponse(
        id=str(uuid.uuid4()),
        project_id=request.project_id,
        language=request.language,
        framework=request.framework or result.get("framework", "unknown"),
        status=result["status"],
        total_tests=result["total_tests"],
        passed_tests=result["passed_tests"],
        failed_tests=result["failed_tests"],
        execution_logs=result.get("execution_logs"),
        created_at=datetime.utcnow(),
    )
    IN_MEMORY_TEST_RUNS[test_run.id] = test_run
    return test_run


@router.get("/{test_run_id}", response_model=TestRunResponse)
async def get_test_run_details(test_run_id: str, db: AsyncSession = Depends(get_db)):
    """Retrieve test execution metrics, logs, and pass/fail summary."""
    test_run = IN_MEMORY_TEST_RUNS.get(test_run_id)
    if not test_run:
        raise HTTPException(status_code=404, detail="Test run not found.")
    return test_run
