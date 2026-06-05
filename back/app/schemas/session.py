from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import GradeEnum, SessionStatusEnum
from app.schemas.exercise import ExerciseResponse
from app.schemas.soldier import SoldierResponse


class SeriesEntry(BaseModel):
    series: int = Field(..., ge=1, le=10)
    score: int = Field(..., ge=0)


class ShootingSessionCreate(BaseModel):
    exercise_id: str
    session_date: date
    location: str | None = Field(None, max_length=200)
    notes: str | None = None


class ShootingSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    instructor_id: str
    exercise_id: str
    session_date: date
    location: str | None
    status: SessionStatusEnum
    notes: str | None
    created_at: datetime
    exercise: ExerciseResponse | None = None


class ShootingResultCreate(BaseModel):
    soldier_id: str
    shots_fired: int = Field(..., ge=0)
    hits_count: int = Field(..., ge=0)
    score: int = Field(..., ge=0)
    time_seconds: int | None = Field(None, ge=0)
    series_data: list[SeriesEntry] | None = None
    notes: str | None = None

    @field_validator("hits_count")
    @classmethod
    def hits_not_exceed_shots(cls, v, info):
        shots = info.data.get("shots_fired")
        if shots is not None and v > shots:
            raise ValueError("hits_count cannot exceed shots_fired")
        return v


class ShootingResultUpdate(BaseModel):
    shots_fired: int | None = Field(None, ge=0)
    hits_count: int | None = Field(None, ge=0)
    score: int | None = Field(None, ge=0)
    time_seconds: int | None = Field(None, ge=0)
    series_data: list[SeriesEntry] | None = None
    notes: str | None = None


class ShootingResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_id: str
    soldier_id: str
    shots_fired: int
    hits_count: int
    score: int
    time_seconds: int | None
    series_data: list | None
    grade: GradeEnum
    notes: str | None
    created_at: datetime
    soldier: SoldierResponse | None = None


class ShootingSessionWithResults(ShootingSessionResponse):
    results: list[ShootingResultResponse] = []
