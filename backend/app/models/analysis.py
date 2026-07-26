import uuid
from datetime import datetime
from typing import List, TYPE_CHECKING
from sqlalchemy import String, Integer, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.vulnerability import Vulnerability


class Analysis(Base):
    __tablename__ = "analyses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id: Mapped[str] = mapped_column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    scanner_type: Mapped[str] = mapped_column(String(50), nullable=False)  # semgrep, bandit, dual
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending, running, completed, failed
    total_issues: Mapped[int] = mapped_column(Integer, default=0)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    completed_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)

    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="analyses")
    vulnerabilities: Mapped[List["Vulnerability"]] = relationship("Vulnerability", back_populates="analysis", cascade="all, delete-orphan")
