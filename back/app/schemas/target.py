from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class TargetBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=20)
    name: str = Field(..., min_length=1, max_length=200)
    width_cm: int | None = Field(None, ge=1)
    height_cm: int | None = Field(None, ge=1)
    scoring_zones: list[Any] | None = None
    description: str | None = None
    scoring_instructions: str | None = None
    image_url: str | None = None


class TargetCreate(TargetBase):
    pass


class TargetUpdate(BaseModel):
    name: str | None = Field(None, max_length=200)
    width_cm: int | None = Field(None, ge=1)
    height_cm: int | None = Field(None, ge=1)
    scoring_zones: list[Any] | None = None
    description: str | None = None
    scoring_instructions: str | None = None
    image_url: str | None = None
    is_active: bool | None = None


class TargetResponse(TargetBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    is_active: bool
