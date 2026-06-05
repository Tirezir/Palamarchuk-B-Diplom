from __future__ import annotations

import uuid
from datetime import date, datetime

from sqlalchemy import (
    Date,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.enums import GradeEnum, SessionStatusEnum


class ShootingSession(Base):
    __tablename__ = "shooting_sessions"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    instructor_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    exercise_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("exercises.id"), nullable=False)
    session_date: Mapped[date] = mapped_column(Date, nullable=False)
    location: Mapped[str | None] = mapped_column(String(200), nullable=True)
    status: Mapped[SessionStatusEnum] = mapped_column(
        SAEnum(SessionStatusEnum, name="sessionstatusenum"),
        nullable=False,
        default=SessionStatusEnum.open,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    instructor: Mapped["User"] = relationship("User", back_populates="sessions")
    exercise: Mapped["Exercise"] = relationship("Exercise", back_populates="sessions")
    results: Mapped[list["ShootingResult"]] = relationship(
        "ShootingResult", back_populates="session", cascade="all, delete-orphan"
    )


class ShootingResult(Base):
    __tablename__ = "shooting_results"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("shooting_sessions.id"), nullable=False)
    soldier_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("soldiers.id"), nullable=False)
    shots_fired: Mapped[int] = mapped_column(Integer, nullable=False)
    hits_count: Mapped[int] = mapped_column(Integer, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    time_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    series_data: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    grade: Mapped[GradeEnum] = mapped_column(SAEnum(GradeEnum, name="gradeenum"), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    __table_args__ = (UniqueConstraint("session_id", "soldier_id", name="uq_session_soldier"),)

    session: Mapped["ShootingSession"] = relationship("ShootingSession", back_populates="results")
    soldier: Mapped["Soldier"] = relationship("Soldier", back_populates="results")
