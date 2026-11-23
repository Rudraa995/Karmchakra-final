"""Baseline: the tables that already exist before Phase 2.

Revision ID: 0001
Revises:
Create Date: 2026-11-21

Your database was created earlier by Base.metadata.create_all(), so these tables already
exist. This migration intentionally does NOTHING. It only marks the starting point so that
Alembic knows which changes come after it.
"""
from typing import Sequence, Union

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
