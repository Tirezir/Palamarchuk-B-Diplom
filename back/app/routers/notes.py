from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.note import SoldierNote
from app.models.soldier import Soldier
from app.models.user import User
from app.schemas.note import NoteCreate, NoteResponse

router = APIRouter(prefix="/api/soldiers/{soldier_id}/notes", tags=["notes"])


@router.get("", response_model=list[NoteResponse])
async def list_notes(
    soldier_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=404, detail="Soldier not found")
    result = await db.execute(
        select(SoldierNote)
        .where(SoldierNote.soldier_id == soldier_id)
        .options(selectinload(SoldierNote.author))
        .order_by(SoldierNote.created_at.desc())
    )
    return result.scalars().all()


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(
    soldier_id: str,
    body: NoteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    soldier = await db.get(Soldier, soldier_id)
    if not soldier:
        raise HTTPException(status_code=404, detail="Soldier not found")
    note = SoldierNote(soldier_id=soldier_id, author_id=current_user.id, text=body.text)
    db.add(note)
    await db.commit()
    result = await db.execute(
        select(SoldierNote)
        .where(SoldierNote.id == note.id)
        .options(selectinload(SoldierNote.author))
    )
    return result.scalar_one()


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    soldier_id: str,
    note_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SoldierNote).where(
            SoldierNote.id == note_id,
            SoldierNote.soldier_id == soldier_id,
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    if note.author_id != current_user.id and current_user.role.value != "admin":
        raise HTTPException(status_code=403, detail="Not allowed")
    await db.delete(note)
    await db.commit()
