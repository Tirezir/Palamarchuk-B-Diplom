from __future__ import annotations

import uuid

from sqlalchemy import Boolean, Enum as SAEnum, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.enums import ExerciseTypeEnum, WeaponTypeEnum


class Exercise(Base):
    __tablename__ = "exercises"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    exercise_type: Mapped[ExerciseTypeEnum] = mapped_column(SAEnum(ExerciseTypeEnum, name="exercisetypeenum"), nullable=False)
    weapon_type: Mapped[WeaponTypeEnum] = mapped_column(SAEnum(WeaponTypeEnum, name="weapontypeenum"), nullable=False)
    total_shots: Mapped[int] = mapped_column(Integer, nullable=False)
    max_score: Mapped[int] = mapped_column(Integer, nullable=False)
    grade_excellent: Mapped[int] = mapped_column(Integer, nullable=False)
    grade_good: Mapped[int] = mapped_column(Integer, nullable=False)
    grade_satisfactory: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    weapon_id: Mapped[str | None] = mapped_column(UUID(as_uuid=False), ForeignKey("weapons.id"), nullable=True, index=True)
    target_id: Mapped[str | None] = mapped_column(UUID(as_uuid=False), ForeignKey("targets.id"), nullable=True, index=True)
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    safety_rules: Mapped[str | None] = mapped_column(Text, nullable=True)
    distance_m: Mapped[int | None] = mapped_column(Integer, nullable=True)
    time_limit_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)

    sessions: Mapped[list["ShootingSession"]] = relationship("ShootingSession", back_populates="exercise")
    weapon: Mapped["Weapon | None"] = relationship("Weapon", back_populates="exercises")
    target: Mapped["Target | None"] = relationship("Target", back_populates="exercises")
