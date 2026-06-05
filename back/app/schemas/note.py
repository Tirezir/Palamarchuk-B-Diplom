from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class NoteCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)


class NoteAuthor(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str


class NoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    soldier_id: str
    author_id: str | None
    author: NoteAuthor | None
    text: str
    created_at: datetime
