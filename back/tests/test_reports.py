import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import ExerciseTypeEnum, WeaponTypeEnum
from app.models.exercise import Exercise
from app.models.soldier import Soldier

_EXCEL_CT = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


async def _create_exercise(db: AsyncSession, code: str = "ВПС-RPT") -> str:
    ex = Exercise(
        code=code,
        name="Тестова (звіти)",
        exercise_type=ExerciseTypeEnum.VPS,
        weapon_type=WeaponTypeEnum.rifle,
        total_shots=3,
        max_score=10,
        grade_excellent=10,
        grade_good=8,
        grade_satisfactory=7,
    )
    db.add(ex)
    await db.commit()
    await db.refresh(ex)
    return ex.id


async def _create_soldier(db: AsyncSession, unit: str = "3-й батальйон") -> str:
    s = Soldier(
        last_name="Петренко",
        first_name="Петро",
        unit=unit,
        weapon_type=WeaponTypeEnum.rifle,
    )
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return s.id


async def _setup_session_with_result(
    client: AsyncClient,
    db: AsyncSession,
    token: str,
    date: str = "2025-11-01",
    unit: str = "3-й батальйон",
) -> tuple[str, str]:
    """Returns (session_id, soldier_id)."""
    ex_id = await _create_exercise(db, code=f"ВПС-R{date[-2:]}")
    soldier_id = await _create_soldier(db, unit=unit)
    headers = {"Authorization": f"Bearer {token}"}

    session_resp = await client.post(
        "/api/sessions",
        json={"exercise_id": ex_id, "session_date": date},
        headers=headers,
    )
    session_id = session_resp.json()["id"]

    await client.post(
        f"/api/sessions/{session_id}/results",
        json={"soldier_id": soldier_id, "shots_fired": 3, "hits_count": 3, "score": 10},
        headers=headers,
    )
    return session_id, soldier_id


# ── Session Excel ───────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_session_excel_ok(client: AsyncClient, instructor_token: str, db: AsyncSession):
    session_id, _ = await _setup_session_with_result(client, db, instructor_token)
    response = await client.get(
        f"/api/reports/session/{session_id}/excel",
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == _EXCEL_CT
    assert len(response.content) > 0


@pytest.mark.asyncio
async def test_session_excel_not_found(client: AsyncClient, instructor_token: str):
    response = await client.get(
        "/api/reports/session/00000000-0000-0000-0000-000000000000/excel",
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_session_excel_no_auth(client: AsyncClient, db: AsyncSession, instructor_token: str):
    session_id, _ = await _setup_session_with_result(
        client, db, instructor_token, date="2025-11-02"
    )
    response = await client.get(f"/api/reports/session/{session_id}/excel")
    assert response.status_code == 403


# ── Soldier Excel ───────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_soldier_excel_ok(client: AsyncClient, instructor_token: str, db: AsyncSession):
    _, soldier_id = await _setup_session_with_result(
        client, db, instructor_token, date="2025-11-03"
    )
    response = await client.get(
        f"/api/reports/soldier/{soldier_id}/excel",
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == _EXCEL_CT
    assert len(response.content) > 0


@pytest.mark.asyncio
async def test_soldier_excel_not_found(client: AsyncClient, instructor_token: str):
    response = await client.get(
        "/api/reports/soldier/00000000-0000-0000-0000-000000000000/excel",
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 404


# ── Unit Excel ──────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_unit_excel_ok(client: AsyncClient, instructor_token: str, db: AsyncSession):
    unit = "4-й батальйон"
    await _setup_session_with_result(
        client, db, instructor_token, date="2025-11-04", unit=unit
    )
    response = await client.get(
        "/api/reports/unit/excel",
        params={"unit": unit, "date_from": "2025-11-01", "date_to": "2025-11-30"},
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == _EXCEL_CT
    assert len(response.content) > 0


@pytest.mark.asyncio
async def test_unit_excel_empty_range(client: AsyncClient, instructor_token: str):
    response = await client.get(
        "/api/reports/unit/excel",
        params={"unit": "Неіснуючий", "date_from": "2020-01-01", "date_to": "2020-01-31"},
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == _EXCEL_CT


@pytest.mark.asyncio
async def test_unit_excel_invalid_date_range(client: AsyncClient, instructor_token: str):
    response = await client.get(
        "/api/reports/unit/excel",
        params={"unit": "Батальйон", "date_from": "2025-12-31", "date_to": "2025-01-01"},
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_unit_excel_missing_params(client: AsyncClient, instructor_token: str):
    response = await client.get(
        "/api/reports/unit/excel",
        params={"unit": "Батальйон"},
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 422
