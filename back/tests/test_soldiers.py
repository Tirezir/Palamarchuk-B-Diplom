import pytest
from httpx import AsyncClient


SOLDIER_PAYLOAD = {
    "last_name": "Шевченко",
    "first_name": "Тарас",
    "patronymic": "Григорович",
    "military_id": "UA-001",
    "unit": "1-й батальйон",
    "weapon_type": "rifle",
}


@pytest.mark.asyncio
async def test_create_soldier(client: AsyncClient, instructor_token: str):
    response = await client.post(
        "/api/soldiers",
        json=SOLDIER_PAYLOAD,
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["last_name"] == "Шевченко"
    assert data["is_active"] is True


@pytest.mark.asyncio
async def test_duplicate_military_id(client: AsyncClient, instructor_token: str):
    payload = {**SOLDIER_PAYLOAD, "military_id": "UA-DUP"}
    headers = {"Authorization": f"Bearer {instructor_token}"}
    await client.post("/api/soldiers", json=payload, headers=headers)
    response = await client.post("/api/soldiers", json=payload, headers=headers)
    assert response.status_code == 409


@pytest.mark.asyncio
async def test_list_soldiers(client: AsyncClient, instructor_token: str):
    response = await client.get(
        "/api/soldiers",
        headers={"Authorization": f"Bearer {instructor_token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data


@pytest.mark.asyncio
async def test_deactivate_soldier(client: AsyncClient, instructor_token: str):
    headers = {"Authorization": f"Bearer {instructor_token}"}
    payload = {**SOLDIER_PAYLOAD, "military_id": "UA-DEL"}
    create_resp = await client.post("/api/soldiers", json=payload, headers=headers)
    soldier_id = create_resp.json()["id"]

    deactivate_resp = await client.patch(f"/api/soldiers/{soldier_id}/deactivate", headers=headers)
    assert deactivate_resp.status_code == 204

    get_resp = await client.get(f"/api/soldiers/{soldier_id}", headers=headers)
    assert get_resp.json()["is_active"] is False
