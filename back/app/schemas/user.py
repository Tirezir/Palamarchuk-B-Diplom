from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import RoleEnum


class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    full_name: str = Field(..., min_length=1, max_length=150)
    role: RoleEnum = RoleEnum.instructor


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    full_name: str | None = Field(None, max_length=150)
    role: RoleEnum | None = None
    is_active: bool | None = None


class UserPasswordChange(BaseModel):
    password: str = Field(..., min_length=6)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    is_active: bool
    created_at: datetime
