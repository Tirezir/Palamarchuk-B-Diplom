import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.enums import WeaponTypeEnum
from app.models.soldier import Soldier
from app.models.user import User
from app.schemas.soldier import SoldierCreate, SoldierResponse, SoldierUpdate
from app.services.stats import get_soldier_stats

router = APIRouter(prefix="/api/soldiers", tags=["soldiers"])


@router.get("", response_model=dict)
async def list_soldiers(
    search: str | None = Query(None),
    unit: str | None = Query(None),
    weapon_type: WeaponTypeEnum | None = Query(None),
    include_inactive: bool = Query(False),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Soldier)
    if not include_inactive:
        stmt = stmt.where(Soldier.is_active.is_(True))
    if search:
        stmt = stmt.where(Soldier.last_name.ilike(f"%{search}%"))
    if unit:
        stmt = stmt.where(Soldier.unit == unit)
    if weapon_type:
        stmt = stmt.where(Soldier.weapon_type == weapon_type)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar()

    offset = (page - 1) * limit
    result = await db.execute(stmt.order_by(Soldier.last_name).offset(offset).limit(limit))
    soldiers = result.scalars().all()

    return {
        "items": [SoldierResponse.model_validate(s) for s in soldiers],
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total else 1,
    }


@router.post("", response_model=SoldierResponse, status_code=status.HTTP_201_CREATED)
async def create_soldier(
    body: SoldierCreate,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if body.military_id:
        existing = await db.execute(select(Soldier).where(Soldier.military_id == body.military_id))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Military ID already registered")
    soldier = Soldier(**body.model_dump())
    db.add(soldier)
    await db.commit()
    await db.refresh(soldier)
    return soldier


@router.get("/{soldier_id}", response_model=SoldierResponse)
async def get_soldier(
    soldier_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Soldier not found")
    return soldier


@router.put("/{soldier_id}", response_model=SoldierResponse)
async def update_soldier(
    soldier_id: str,
    body: SoldierUpdate,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Soldier not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(soldier, field, value)
    await db.commit()
    await db.refresh(soldier)
    return soldier


@router.patch("/{soldier_id}/deactivate", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_soldier(
    soldier_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Soldier not found")
    soldier.is_active = False
    await db.commit()


@router.get("/{soldier_id}/stats")
async def get_stats(
    soldier_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Soldier not found")
    return await get_soldier_stats(db, soldier_id)
