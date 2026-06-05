from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.target import Target
from app.models.user import User
from app.schemas.target import TargetCreate, TargetResponse, TargetUpdate

router = APIRouter(prefix="/api/targets", tags=["targets"])


@router.get("", response_model=list[TargetResponse])
async def list_targets(
    is_active: bool | None = Query(None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Target)
    if is_active is not None:
        stmt = stmt.where(Target.is_active == is_active)
    result = await db.execute(stmt.order_by(Target.code))
    return result.scalars().all()


@router.post("", response_model=TargetResponse, status_code=status.HTTP_201_CREATED)
async def create_target(
    body: TargetCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(Target).where(Target.code == body.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Target code already exists")
    target = Target(**body.model_dump())
    db.add(target)
    await db.commit()
    await db.refresh(target)
    return target


@router.get("/{target_id}", response_model=TargetResponse)
async def get_target(
    target_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    target = await db.get(Target, target_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target not found")
    return target


@router.put("/{target_id}", response_model=TargetResponse)
async def update_target(
    target_id: str,
    body: TargetUpdate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    target = await db.get(Target, target_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(target, field, value)
    await db.commit()
    await db.refresh(target)
    return target
