"""Add user_id to all submission tables (who submitted it).

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-21

- The column is NULLABLE, so all old records stay valid (they simply have no owner).
- If a user account is deleted, their contributions are kept (ON DELETE SET NULL).
- The migration is safe to run twice: it skips a table that already has user_id
  (for example a brand-new database created from the updated models).
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = [
    "tree_submissions",
    "emergency_reports",
    "feed_animal_submissions",
    "rescue_reports",
    "adoption_help_submissions",
]


def _has_column(inspector, table: str, column: str) -> bool:
    return column in [c["name"] for c in inspector.get_columns(table)]


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    for table in TABLES:
        if _has_column(inspector, table, "user_id"):
            continue
        op.add_column(table, sa.Column("user_id", sa.Integer(), nullable=True))
        op.create_index(f"ix_{table}_user_id", table, ["user_id"])
        op.create_foreign_key(
            f"fk_{table}_user_id",
            table,
            "registrations",
            ["user_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    for table in TABLES:
        if _has_column(inspector, table, "user_id"):
            # Dropping the column also drops its index and foreign key in PostgreSQL.
            op.drop_column(table, "user_id")
