from pydantic_settings import BaseSettings
from pydantic import Field
from typing import List


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Software Tester Platform"
    API_V1_STR: str = "/api/v1"
    ENV: str = "development"
    DEBUG: bool = True

    # Database Settings
    DATABASE_URL: str = Field(
        default="sqlite+aiosqlite:///./test_platform.db",
        description="Async SQLite Database connection string",
    )

    # Gemini AI Configuration
    GEMINI_API_KEY: str = Field(default="", description="Google Gemini API Key")
    GEMINI_MODEL: str = Field(default="gemini-2.5-flash", description="Gemini LLM model version")

    # GitHub API Configuration
    GITHUB_TOKEN: str = Field(default="", description="GitHub Personal Access Token for PR creation")

    # CORS Settings
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
