import asyncio
from typing import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.core.database import get_db
from app.core.security import hash_password
from app.main import app
from app.models import Base
from app.models.enums import RoleEnum
from app.models.user import User

TEST_DB_URL = "postgresql+asyncpg://shooting_user:changeme@localhost:5432/shooting_test"

engine_test = create_async_engine(TEST_DB_URL, echo=False)
TestSessionLocal = async_sessionmaker(engine_test, expire_on_commit=False)


async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
    async with TestSessionLocal() as session:
        yield session


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session", autouse=True)
async def create_tables():
    async with engine_test.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine_test.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def db() -> AsyncGenerator[AsyncSession, None]:
    async with TestSessionLocal() as session:
        yield session


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture
async def admin_token(db: AsyncSession, client: AsyncClient) -> str:
    user = User(
        username="test_admin",
        full_name="Test Admin",
        hashed_password=hash_password("testpass123"),
        role=RoleEnum.admin,
    )
    db.add(user)
    await db.commit()
    response = await client.post("/api/auth/login", json={"username": "test_admin", "password": "testpass123"})
    return response.json()["access_token"]


@pytest_asyncio.fixture
async def instructor_token(db: AsyncSession, client: AsyncClient) -> str:
    user = User(
        username="test_instructor",
        full_name="Test Instructor",
        hashed_password=hash_password("testpass123"),
        role=RoleEnum.instructor,
    )
    db.add(user)
    await db.commit()
    response = await client.post("/api/auth/login", json={"username": "test_instructor", "password": "testpass123"})
    return response.json()["access_token"]
