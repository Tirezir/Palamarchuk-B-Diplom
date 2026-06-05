from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.enums import ExerciseTypeEnum, WeaponTypeEnum
from app.schemas.weapon import WeaponResponse
from app.schemas.target import TargetResponse


class ExerciseBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=20)
    name: str = Field(..., min_length=1, max_length=200)
    exercise_type: ExerciseTypeEnum
    weapon_type: WeaponTypeEnum
    total_shots: int = Field(..., ge=1)
    max_score: int = Field(..., ge=1)
    grade_excellent: int = Field(..., ge=0)
    grade_good: int = Field(..., ge=0)
    grade_satisfactory: int = Field(..., ge=0)
    description: str | None = None
    weapon_id: str | None = None
    target_id: str | None = None
    instructions: str | None = None
    safety_rules: str | None = None
    distance_m: int | None = None
    time_limit_seconds: int | None = None

    @model_validator(mode="after")
    def validate_thresholds(self):
        if not (self.grade_excellent >= self.grade_good >= self.grade_satisfactory >= 0):
            raise ValueError("Grade thresholds must satisfy: excellent >= good >= satisfactory >= 0")
        if self.grade_excellent > self.max_score:
            raise ValueError("grade_excellent cannot exceed max_score")
        return self


class ExerciseCreate(ExerciseBase):
    pass


class ExerciseUpdate(BaseModel):
    name: str | None = Field(None, max_length=200)
    total_shots: int | None = Field(None, ge=1)
    max_score: int | None = Field(None, ge=1)
    grade_excellent: int | None = Field(None, ge=0)
    grade_good: int | None = Field(None, ge=0)
    grade_satisfactory: int | None = Field(None, ge=0)
    description: str | None = None
    is_active: bool | None = None
    weapon_id: str | None = None
    target_id: str | None = None
    instructions: str | None = None
    safety_rules: str | None = None
    distance_m: int | None = None
    time_limit_seconds: int | None = None


class ExerciseResponse(ExerciseBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    is_active: bool
    weapon: WeaponResponse | None = None
    target: TargetResponse | None = None
