from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.enums import WeaponTypeEnum
from app.models.user import User
from app.models.weapon import Weapon
from app.schemas.weapon import WeaponCreate, WeaponResponse, WeaponUpdate

router = APIRouter(prefix="/api/weapons", tags=["weapons"])


@router.get("", response_model=list[WeaponResponse])
async def list_weapons(
    weapon_type: WeaponTypeEnum | None = Query(None),
    is_active: bool | None = Query(None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Weapon)
    if weapon_type:
        stmt = stmt.where(Weapon.weapon_type == weapon_type)
    if is_active is not None:
        stmt = stmt.where(Weapon.is_active == is_active)
    result = await db.execute(stmt.order_by(Weapon.weapon_type, Weapon.code))
    return result.scalars().all()


@router.post("", response_model=WeaponResponse, status_code=status.HTTP_201_CREATED)
async def create_weapon(
    body: WeaponCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(Weapon).where(Weapon.code == body.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Weapon code already exists")
    weapon = Weapon(**body.model_dump())
    db.add(weapon)
    await db.commit()
    await db.refresh(weapon)
    return weapon


@router.get("/{weapon_id}", response_model=WeaponResponse)
async def get_weapon(
    weapon_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    weapon = await db.get(Weapon, weapon_id)
    if not weapon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weapon not found")
    return weapon


@router.put("/{weapon_id}", response_model=WeaponResponse)
async def update_weapon(
    weapon_id: str,
    body: WeaponUpdate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    weapon = await db.get(Weapon, weapon_id)
    if not weapon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weapon not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(weapon, field, value)
    await db.commit()
    await db.refresh(weapon)
    return weapon
