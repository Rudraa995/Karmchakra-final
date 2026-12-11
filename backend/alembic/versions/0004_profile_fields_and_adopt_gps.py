"""Add profile fields (phone, bio, avatar, notification prefs) and
adoption GPS columns.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-11

Safe to run twice: columns that already exist (for example the server
created them with create_all) are skipped.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ADDITIONS = {
    "registrations": [
        sa.Column("phone", sa.String(20), nullable=True),
        sa.Column("bio", sa.String(160), nullable=True),
        sa.Column("avatar_path", sa.String(500), nullable=True),
        sa.Column("notification_prefs", sa.Text(), nullable=True),
    ],
    "adoption_help_submissions": [
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
    ],
}


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    tables = set(inspector.get_table_names())
    for table, columns in ADDITIONS.items():
        if table not in tables:
            continue
        existing = {c["name"] for c in inspector.get_columns(table)}
        for column in columns:
            if column.name not in existing:
                op.add_column(table, column)


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    tables = set(inspector.get_table_names())
    for table, columns in ADDITIONS.items():
        if table not in tables:
            continue
        existing = {c["name"] for c in inspector.get_columns(table)}
        for column in reversed(columns):
            if column.name in existing:
                op.drop_column(table, column.name)
