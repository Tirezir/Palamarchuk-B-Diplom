from datetime import date
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.session import ShootingResult, ShootingSession
from app.models.soldier import Soldier
from app.models.user import User
from app.services.excel_export import (
    create_session_workbook,
    create_soldier_workbook,
    create_unit_workbook,
)
from app.services.stats import get_soldier_stats

router = APIRouter(prefix="/api/reports", tags=["reports"])

_EXCEL_MEDIA = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def _cd(filename: str) -> str:
    """Generate Content-Disposition header with UTF-8 encoded filename (RFC 5987)."""
    # Use only RFC 5987 encoding which properly supports UTF-8
    # filename* parameter with UTF-8 encoding for modern browsers
    encoded = quote(filename, safe='')
    return f"attachment; filename*=UTF-8''{encoded}"


@router.get("/session/{session_id}/excel")
async def export_session(
    session_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ShootingSession)
        .where(ShootingSession.id == session_id)
        .options(
            selectinload(ShootingSession.exercise),
            selectinload(ShootingSession.results).selectinload(ShootingResult.soldier),
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    buf = create_session_workbook(session, session.results)
    filename = f"session_{session.session_date}_{session.exercise.code}.xlsx"
    return Response(
        content=buf.getvalue(),
        media_type=_EXCEL_MEDIA,
        headers={"Content-Disposition": _cd(filename)},
    )


@router.get("/soldier/{soldier_id}/excel")
async def export_soldier(
    soldier_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=404, detail="Soldier not found")
    stats = await get_soldier_stats(db, soldier_id)
    buf = create_soldier_workbook(soldier, stats["results"])
    name = f"{soldier.last_name}_{soldier.first_name}.xlsx"
    return Response(
        content=buf.getvalue(),
        media_type=_EXCEL_MEDIA,
        headers={"Content-Disposition": _cd(name)},
    )


@router.get("/unit/excel")
async def export_unit(
    unit: str = Query(...),
    date_from: date = Query(...),
    date_to: date = Query(...),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if date_from > date_to:
        raise HTTPException(status_code=400, detail="date_from must be before date_to")

    stmt = (
        select(ShootingResult)
        .join(ShootingResult.session)
        .join(ShootingResult.soldier)
        .where(
            Soldier.unit == unit,
            ShootingSession.session_date >= date_from,
            ShootingSession.session_date <= date_to,
        )
        .options(
            selectinload(ShootingResult.soldier),
            selectinload(ShootingResult.session).selectinload(ShootingSession.exercise),
        )
        .order_by(ShootingSession.session_date, Soldier.last_name)
    )
    result = await db.execute(stmt)
    results = result.scalars().all()

    rows = [
        {
            "soldier": r.soldier,
            "exercise_code": r.session.exercise.code,
            "session_date": r.session.session_date,
            "shots_fired": r.shots_fired,
            "hits_count": r.hits_count,
            "score": r.score,
            "time_seconds": r.time_seconds,
            "grade": r.grade.value,
            "notes": r.notes or "",
        }
        for r in results
    ]

    buf = create_unit_workbook(unit, date_from, date_to, rows)
    filename = f"unit_{unit}_{date_from}_{date_to}.xlsx"
    return Response(
        content=buf.getvalue(),
        media_type=_EXCEL_MEDIA,
        headers={"Content-Disposition": _cd(filename)},
    )
