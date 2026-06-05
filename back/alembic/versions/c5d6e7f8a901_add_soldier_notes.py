"""add soldier notes

Revision ID: c5d6e7f8a901
Revises: b4c5d6e7f8a9
Create Date: 2026-06-05 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = 'c5d6e7f8a901'
down_revision: Union[str, None] = 'b4c5d6e7f8a9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'soldier_notes',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('soldier_id', postgresql.UUID(as_uuid=False),
                  sa.ForeignKey('soldiers.id', ondelete='CASCADE'), nullable=False),
        sa.Column('author_id', postgresql.UUID(as_uuid=False),
                  sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_soldier_notes_soldier_id', 'soldier_notes', ['soldier_id'])


def downgrade() -> None:
    op.drop_index('ix_soldier_notes_soldier_id', table_name='soldier_notes')
    op.drop_table('soldier_notes')
