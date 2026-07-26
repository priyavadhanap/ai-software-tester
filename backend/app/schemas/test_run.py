from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TestExecutionRequest(BaseModel):
    project_id: str
    language: str
    framework: Optional[str] = None
    test_code: str
    source_code: Optional[str] = None


class TestRunResponse(BaseModel):
    id: str
    project_id: str
    language: str
    framework: str
    status: str
    total_tests: int
    passed_tests: int
    failed_tests: int
    execution_logs: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AIGenerateTestRequest(BaseModel):
    project_id: str
    language: str
    code_snippet: str
    context_notes: Optional[str] = None


class AIGenerateTestResponse(BaseModel):
    generated_test_code: str
    language: str
    framework: str
    explanation: str
