from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class SoldierNote(Base):
    __tablename__ = "soldier_notes"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    soldier_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("soldiers.id", ondelete="CASCADE"), nullable=False)
    author_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    soldier: Mapped["Soldier"] = relationship("Soldier", back_populates="notes")
    author: Mapped["User"] = relationship("User")
