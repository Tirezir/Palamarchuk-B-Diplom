import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import ExerciseTypeEnum, WeaponTypeEnum
from app.models.exercise import Exercise
from app.models.soldier import Soldier


async def _create_exercise(db: AsyncSession) -> str:
    ex = Exercise(
        code="ВПС-TEST",
        name="Тестова вправа",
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


async def _create_soldier(db: AsyncSession) -> str:
    s = Soldier(
        last_name="Іванов",
        first_name="Іван",
        unit="2-й батальйон",
        weapon_type=WeaponTypeEnum.rifle,
    )
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return s.id


@pytest.mark.asyncio
async def test_create_session(client: AsyncClient, instructor_token: str, db: AsyncSession):
    ex_id = await _create_exercise(db)
    headers = {"Authorization": f"Bearer {instructor_token}"}
    response = await client.post(
        "/api/sessions",
        json={"exercise_id": ex_id, "session_date": "2025-10-01", "location": "Полігон"},
        headers=headers,
    )
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "open"
    assert data["exercise_id"] == ex_id


@pytest.mark.asyncio
async def test_add_result_and_close(client: AsyncClient, instructor_token: str, db: AsyncSession):
    ex_id = await _create_exercise(db)
    soldier_id = await _create_soldier(db)
    headers = {"Authorization": f"Bearer {instructor_token}"}

    session_resp = await client.post(
        "/api/sessions",
        json={"exercise_id": ex_id, "session_date": "2025-10-02"},
        headers=headers,
    )
    session_id = session_resp.json()["id"]

    result_resp = await client.post(
        f"/api/sessions/{session_id}/results",
        json={"soldier_id": soldier_id, "shots_fired": 3, "hits_count": 3, "score": 10},
        headers=headers,
    )
    assert result_resp.status_code == 201
    result_data = result_resp.json()
    assert result_data["grade"] == "excellent"

    close_resp = await client.patch(f"/api/sessions/{session_id}/close", headers=headers)
    assert close_resp.status_code == 200
    assert close_resp.json()["status"] == "closed"

    locked_resp = await client.post(
        f"/api/sessions/{session_id}/results",
        json={"soldier_id": soldier_id, "shots_fired": 3, "hits_count": 2, "score": 8},
        headers=headers,
    )
    assert locked_resp.status_code == 409


@pytest.mark.asyncio
async def test_duplicate_result_rejected(client: AsyncClient, instructor_token: str, db: AsyncSession):
    ex_id = await _create_exercise(db)
    soldier_id = await _create_soldier(db)
    headers = {"Authorization": f"Bearer {instructor_token}"}

    session_resp = await client.post(
        "/api/sessions",
        json={"exercise_id": ex_id, "session_date": "2025-10-03"},
        headers=headers,
    )
    session_id = session_resp.json()["id"]
    payload = {"soldier_id": soldier_id, "shots_fired": 3, "hits_count": 2, "score": 8}

    first = await client.post(f"/api/sessions/{session_id}/results", json=payload, headers=headers)
    assert first.status_code == 201
    second = await client.post(f"/api/sessions/{session_id}/results", json=payload, headers=headers)
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_grade_calculation(client: AsyncClient, instructor_token: str, db: AsyncSession):
    ex_id = await _create_exercise(db)
    soldier_id = await _create_soldier(db)
    headers = {"Authorization": f"Bearer {instructor_token}"}

    session_resp = await client.post(
        "/api/sessions",
        json={"exercise_id": ex_id, "session_date": "2025-10-04"},
        headers=headers,
    )
    session_id = session_resp.json()["id"]

    cases = [(10, "excellent"), (8, "good"), (7, "satisfactory"), (5, "unsatisfactory")]
    soldiers_used = [soldier_id]
    for score, expected_grade in cases:
        s = await _create_soldier(db)
        resp = await client.post(
            f"/api/sessions/{session_id}/results",
            json={"soldier_id": s, "shots_fired": 3, "hits_count": score // 3, "score": score},
            headers=headers,
        )
        assert resp.status_code == 201
        assert resp.json()["grade"] == expected_grade
