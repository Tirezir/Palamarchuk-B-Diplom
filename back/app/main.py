from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import AsyncSessionLocal
from app.core.seed import run_seed
from app.routers import auth, exercises, notes, reports, sessions, soldiers, users
from app.routers import weapons, targets


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with AsyncSessionLocal() as db:
        await run_seed(db)
    yield


app = FastAPI(
    title="Shooting Results Analysis System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(soldiers.router)
app.include_router(weapons.router)
app.include_router(targets.router)
app.include_router(exercises.router)
app.include_router(sessions.router)
app.include_router(notes.router)
app.include_router(reports.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
