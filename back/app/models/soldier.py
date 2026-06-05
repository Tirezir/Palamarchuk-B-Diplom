from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.enums import WeaponTypeEnum


class Soldier(Base):
    __tablename__ = "soldiers"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    last_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    patronymic: Mapped[str | None] = mapped_column(String(100), nullable=True)
    military_id: Mapped[str | None] = mapped_column(String(50), unique=True, nullable=True)
    unit: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    weapon_type: Mapped[WeaponTypeEnum] = mapped_column(SAEnum(WeaponTypeEnum, name="weapontypeenum"), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    results: Mapped[list["ShootingResult"]] = relationship("ShootingResult", back_populates="soldier")
    notes: Mapped[list["SoldierNote"]] = relationship("SoldierNote", back_populates="soldier", cascade="all, delete-orphan")
