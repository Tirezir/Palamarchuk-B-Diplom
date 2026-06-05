from __future__ import annotations

import uuid

from sqlalchemy import Boolean, Enum as SAEnum, Float, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.enums import WeaponTypeEnum


class Weapon(Base):
    __tablename__ = "weapons"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    weapon_type: Mapped[WeaponTypeEnum] = mapped_column(
        SAEnum(WeaponTypeEnum, name="weapontypeenum", create_type=False), nullable=False
    )

    caliber: Mapped[str | None] = mapped_column(String(50), nullable=True)
    effective_range_m: Mapped[int | None] = mapped_column(Integer, nullable=True)
    magazine_capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    weight_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    muzzle_velocity_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fire_modes: Mapped[str | None] = mapped_column(String(150), nullable=True)
    length_mm: Mapped[int | None] = mapped_column(Integer, nullable=True)
    barrel_length_mm: Mapped[int | None] = mapped_column(Integer, nullable=True)

    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    safety_rules: Mapped[str | None] = mapped_column(Text, nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    exercises: Mapped[list["Exercise"]] = relationship("Exercise", back_populates="weapon")
