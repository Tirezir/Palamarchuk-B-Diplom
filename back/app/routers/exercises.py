from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.enums import ExerciseTypeEnum, WeaponTypeEnum
from app.models.exercise import Exercise
from app.models.target import Target
from app.models.user import User
from app.models.weapon import Weapon
from app.schemas.exercise import ExerciseCreate, ExerciseResponse, ExerciseUpdate

router = APIRouter(prefix="/api/exercises", tags=["exercises"])

_LOAD_OPTS = [selectinload(Exercise.weapon), selectinload(Exercise.target)]


async def _get_with_relations(db: AsyncSession, exercise_id: str) -> Exercise | None:
    result = await db.execute(
        select(Exercise).options(*_LOAD_OPTS).where(Exercise.id == exercise_id)
    )
    return result.scalar_one_or_none()


@router.get("", response_model=list[ExerciseResponse])
async def list_exercises(
    exercise_type: ExerciseTypeEnum | None = Query(None),
    weapon_type: WeaponTypeEnum | None = Query(None),
    is_active: bool | None = Query(None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Exercise).options(*_LOAD_OPTS)
    if exercise_type:
        stmt = stmt.where(Exercise.exercise_type == exercise_type)
    if weapon_type:
        stmt = stmt.where(Exercise.weapon_type == weapon_type)
    if is_active is not None:
        stmt = stmt.where(Exercise.is_active == is_active)
    result = await db.execute(stmt.order_by(Exercise.code))
    return result.scalars().all()


@router.post("", response_model=ExerciseResponse, status_code=status.HTTP_201_CREATED)
async def create_exercise(
    body: ExerciseCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(Exercise).where(Exercise.code == body.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Exercise code already exists")
    if body.weapon_id:
        if not await db.get(Weapon, body.weapon_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weapon not found")
    if body.target_id:
        if not await db.get(Target, body.target_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target not found")
    exercise = Exercise(**body.model_dump())
    db.add(exercise)
    await db.commit()
    return await _get_with_relations(db, exercise.id)


@router.get("/{exercise_id}", response_model=ExerciseResponse)
async def get_exercise(
    exercise_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exercise = await _get_with_relations(db, exercise_id)
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found")
    return exercise


@router.put("/{exercise_id}", response_model=ExerciseResponse)
async def update_exercise(
    exercise_id: str,
    body: ExerciseUpdate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    exercise = await db.get(Exercise, exercise_id)
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found")
    data = body.model_dump(exclude_unset=True)
    if "weapon_id" in data and data["weapon_id"]:
        if not await db.get(Weapon, data["weapon_id"]):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weapon not found")
    if "target_id" in data and data["target_id"]:
        if not await db.get(Target, data["target_id"]):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target not found")
    for field, value in data.items():
        setattr(exercise, field, value)
    await db.commit()
    return await _get_with_relations(db, exercise_id)
