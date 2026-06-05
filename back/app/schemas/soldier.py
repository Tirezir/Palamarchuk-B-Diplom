from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import WeaponTypeEnum


class SoldierBase(BaseModel):
    last_name: str = Field(..., min_length=1, max_length=100)
    first_name: str = Field(..., min_length=1, max_length=100)
    patronymic: str | None = Field(None, max_length=100)
    military_id: str | None = Field(None, max_length=50)
    unit: str = Field(..., min_length=1, max_length=150)
    weapon_type: WeaponTypeEnum


class SoldierCreate(SoldierBase):
    pass


class SoldierUpdate(BaseModel):
    last_name: str | None = Field(None, max_length=100)
    first_name: str | None = Field(None, max_length=100)
    patronymic: str | None = Field(None, max_length=100)
    military_id: str | None = Field(None, max_length=50)
    unit: str | None = Field(None, max_length=150)
    weapon_type: WeaponTypeEnum | None = None


class SoldierResponse(SoldierBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    is_active: bool
    created_at: datetime
