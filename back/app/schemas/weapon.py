from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import WeaponTypeEnum


class WeaponBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=20)
    name: str = Field(..., min_length=1, max_length=200)
    weapon_type: WeaponTypeEnum
    caliber: str | None = None
    effective_range_m: int | None = Field(None, ge=0)
    magazine_capacity: int | None = Field(None, ge=1)
    weight_kg: float | None = Field(None, ge=0)
    muzzle_velocity_ms: int | None = Field(None, ge=0)
    fire_modes: str | None = None
    length_mm: int | None = Field(None, ge=0)
    barrel_length_mm: int | None = Field(None, ge=0)
    description: str | None = None
    instructions: str | None = None
    safety_rules: str | None = None
    image_url: str | None = None


class WeaponCreate(WeaponBase):
    pass


class WeaponUpdate(BaseModel):
    name: str | None = Field(None, max_length=200)
    caliber: str | None = None
    effective_range_m: int | None = Field(None, ge=0)
    magazine_capacity: int | None = Field(None, ge=1)
    weight_kg: float | None = Field(None, ge=0)
    muzzle_velocity_ms: int | None = Field(None, ge=0)
    fire_modes: str | None = None
    length_mm: int | None = Field(None, ge=0)
    barrel_length_mm: int | None = Field(None, ge=0)
    description: str | None = None
    instructions: str | None = None
    safety_rules: str | None = None
    image_url: str | None = None
    is_active: bool | None = None


class WeaponResponse(WeaponBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    is_active: bool
