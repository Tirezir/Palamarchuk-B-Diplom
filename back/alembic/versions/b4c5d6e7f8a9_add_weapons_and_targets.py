"""add weapons and targets

Revision ID: b4c5d6e7f8a9
Revises: 115678d39e93
Create Date: 2026-05-18 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = 'b4c5d6e7f8a9'
down_revision: Union[str, None] = '115678d39e93'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'weapons',
        sa.Column('id', sa.UUID(as_uuid=False), nullable=False),
        sa.Column('code', sa.String(length=20), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('weapon_type', sa.Enum('pistol', 'rifle', 'sniper', name='weapontypeenum', create_type=False), nullable=False),
        sa.Column('caliber', sa.String(length=50), nullable=True),
        sa.Column('effective_range_m', sa.Integer(), nullable=True),
        sa.Column('magazine_capacity', sa.Integer(), nullable=True),
        sa.Column('weight_kg', sa.Float(), nullable=True),
        sa.Column('muzzle_velocity_ms', sa.Integer(), nullable=True),
        sa.Column('fire_modes', sa.String(length=150), nullable=True),
        sa.Column('length_mm', sa.Integer(), nullable=True),
        sa.Column('barrel_length_mm', sa.Integer(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('instructions', sa.Text(), nullable=True),
        sa.Column('safety_rules', sa.Text(), nullable=True),
        sa.Column('image_url', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_weapons_code'), 'weapons', ['code'], unique=True)

    op.create_table(
        'targets',
        sa.Column('id', sa.UUID(as_uuid=False), nullable=False),
        sa.Column('code', sa.String(length=20), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('width_cm', sa.Integer(), nullable=True),
        sa.Column('height_cm', sa.Integer(), nullable=True),
        sa.Column('scoring_zones', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('scoring_instructions', sa.Text(), nullable=True),
        sa.Column('image_url', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_targets_code'), 'targets', ['code'], unique=True)

    op.add_column('exercises', sa.Column('weapon_id', sa.UUID(as_uuid=False), nullable=True))
    op.add_column('exercises', sa.Column('target_id', sa.UUID(as_uuid=False), nullable=True))
    op.add_column('exercises', sa.Column('instructions', sa.Text(), nullable=True))
    op.add_column('exercises', sa.Column('safety_rules', sa.Text(), nullable=True))
    op.add_column('exercises', sa.Column('distance_m', sa.Integer(), nullable=True))
    op.add_column('exercises', sa.Column('time_limit_seconds', sa.Integer(), nullable=True))

    op.create_foreign_key('fk_exercises_weapon_id', 'exercises', 'weapons', ['weapon_id'], ['id'])
    op.create_foreign_key('fk_exercises_target_id', 'exercises', 'targets', ['target_id'], ['id'])
    op.create_index('ix_exercises_weapon_id', 'exercises', ['weapon_id'])
    op.create_index('ix_exercises_target_id', 'exercises', ['target_id'])


def downgrade() -> None:
    op.drop_index('ix_exercises_target_id', table_name='exercises')
    op.drop_index('ix_exercises_weapon_id', table_name='exercises')
    op.drop_constraint('fk_exercises_target_id', 'exercises', type_='foreignkey')
    op.drop_constraint('fk_exercises_weapon_id', 'exercises', type_='foreignkey')
    op.drop_column('exercises', 'time_limit_seconds')
    op.drop_column('exercises', 'distance_m')
    op.drop_column('exercises', 'safety_rules')
    op.drop_column('exercises', 'instructions')
    op.drop_column('exercises', 'target_id')
    op.drop_column('exercises', 'weapon_id')

    op.drop_index(op.f('ix_targets_code'), table_name='targets')
    op.drop_table('targets')

    op.drop_index(op.f('ix_weapons_code'), table_name='weapons')
    op.drop_table('weapons')
