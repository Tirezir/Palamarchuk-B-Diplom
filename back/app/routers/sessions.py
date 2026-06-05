import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.enums import GradeEnum, SessionStatusEnum
from app.models.exercise import Exercise
from app.models.session import ShootingResult, ShootingSession
from app.models.user import User
from app.schemas.session import (
    ShootingResultCreate,
    ShootingResultResponse,
    ShootingResultUpdate,
    ShootingSessionCreate,
    ShootingSessionResponse,
    ShootingSessionWithResults,
)
from app.services.stats import calculate_grade

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.get("", response_model=dict)
async def list_sessions(
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
    exercise_id: str | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(ShootingSession).options(
        selectinload(ShootingSession.exercise).options(
            selectinload(Exercise.weapon),
            selectinload(Exercise.target),
        )
    )
    if date_from:
        stmt = stmt.where(ShootingSession.session_date >= date_from)
    if date_to:
        stmt = stmt.where(ShootingSession.session_date <= date_to)
    if exercise_id:
        stmt = stmt.where(ShootingSession.exercise_id == exercise_id)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar()
    offset = (page - 1) * limit
    result = await db.execute(stmt.order_by(ShootingSession.session_date.desc()).offset(offset).limit(limit))
    sessions = result.scalars().all()

    return {
        "items": [ShootingSessionResponse.model_validate(s) for s in sessions],
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total else 1,
    }


@router.post("", response_model=ShootingSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    body: ShootingSessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exercise = await db.get(Exercise, body.exercise_id)
    if not exercise or not exercise.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found or inactive")
    session = ShootingSession(
        instructor_id=current_user.id,
        exercise_id=body.exercise_id,
        session_date=body.session_date,
        location=body.location,
        notes=body.notes,
    )
    db.add(session)
    await db.commit()
    result = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session.id)
        .options(
            selectinload(ShootingSession.exercise).options(
                selectinload(Exercise.weapon),
                selectinload(Exercise.target),
            )
        )
    )
    return result.scalar_one()


@router.get("/{session_id}", response_model=ShootingSessionWithResults)
async def get_session(
    session_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session_id)
        .options(
            selectinload(ShootingSession.exercise).options(
                selectinload(Exercise.weapon),
                selectinload(Exercise.target),
            ),
            selectinload(ShootingSession.results).selectinload(ShootingResult.soldier),
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return session


@router.patch("/{session_id}/close", response_model=ShootingSessionResponse)
async def close_session(
    session_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session_id)
        .options(
            selectinload(ShootingSession.exercise).options(
                selectinload(Exercise.weapon),
                selectinload(Exercise.target),
            )
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    session.status = SessionStatusEnum.closed
    await db.commit()
    result2 = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session_id)
        .options(
            selectinload(ShootingSession.exercise).options(
                selectinload(Exercise.weapon),
                selectinload(Exercise.target),
            )
        )
    )
    return result2.scalar_one()


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: str,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(ShootingSession, session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    if session.status == SessionStatusEnum.closed:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Cannot delete a closed session")
    await db.delete(session)
    await db.commit()


@router.post("/{session_id}/results", response_model=ShootingResultResponse, status_code=status.HTTP_201_CREATED)
async def add_result(
    session_id: str,
    body: ShootingResultCreate,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result_row = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session_id)
        .options(selectinload(ShootingSession.exercise))
    )
    session = result_row.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    if session.status == SessionStatusEnum.closed:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Session is closed")

    dup = await db.execute(
        select(ShootingResult).where(
            ShootingResult.session_id == session_id,
            ShootingResult.soldier_id == body.soldier_id,
        )
    )
    if dup.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Result for this soldier already exists in session")

    grade_value = calculate_grade(body.score, session.exercise)
    series = [e.model_dump() for e in body.series_data] if body.series_data else None

    shooting_result = ShootingResult(
        session_id=session_id,
        soldier_id=body.soldier_id,
        shots_fired=body.shots_fired,
        hits_count=body.hits_count,
        score=body.score,
        time_seconds=body.time_seconds,
        series_data=series,
        grade=GradeEnum(grade_value),
        notes=body.notes,
    )
    db.add(shooting_result)
    await db.commit()
    await db.refresh(shooting_result, ["soldier"])
    return shooting_result


@router.put("/{session_id}/results/{result_id}", response_model=ShootingResultResponse)
async def update_result(
    session_id: str,
    result_id: str,
    body: ShootingResultUpdate,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session_row = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session_id)
        .options(selectinload(ShootingSession.exercise))
    )
    session = session_row.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    if session.status == SessionStatusEnum.closed:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Session is closed")

    result_row = await db.execute(
        select(ShootingResult)
        .where(ShootingResult.id == result_id, ShootingResult.session_id == session_id)
        .options(selectinload(ShootingResult.soldier))
    )
    shooting_result = result_row.scalar_one_or_none()
    if not shooting_result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not found")

    updates = body.model_dump(exclude_none=True)
    if "series_data" in updates and updates["series_data"] is not None:
        updates["series_data"] = [e.model_dump() for e in body.series_data]
    for field, value in updates.items():
        setattr(shooting_result, field, value)

    new_score = shooting_result.score
    grade_value = calculate_grade(new_score, session.exercise)
    shooting_result.grade = GradeEnum(grade_value)

    await db.commit()
    await db.refresh(shooting_result)
    return shooting_result


@router.delete("/{session_id}/results/{result_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_result(
    session_id: str,
    result_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(ShootingSession, session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    if session.status == SessionStatusEnum.closed:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Session is closed")

    result_row = await db.execute(
        select(ShootingResult).where(
            ShootingResult.id == result_id,
            ShootingResult.session_id == session_id,
        )
    )
    shooting_result = result_row.scalar_one_or_none()
    if not shooting_result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not found")
    await db.delete(shooting_result)
    await db.commit()
