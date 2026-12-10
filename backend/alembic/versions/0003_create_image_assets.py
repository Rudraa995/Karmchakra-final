"""Create image_assets (facts + fingerprints of each uploaded photo).

Revision ID: 0003
Revises: 0002
Create Date: 2026-11-25

Safe to run twice: if the table already exists (for example the server created it with
create_all), the migration does nothing.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if "image_assets" in sa.inspect(op.get_bind()).get_table_names():
        return
    op.create_table(
        "image_assets",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("tree_submission_id", sa.Integer(),
                  sa.ForeignKey("tree_submissions.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("registrations.id", ondelete="SET NULL"), nullable=True),
        sa.Column("sha256", sa.String(64), nullable=False),
        sa.Column("dhash", sa.String(16), nullable=True),
        sa.Column("real_format", sa.String(10), nullable=False),
        sa.Column("width", sa.Integer(), nullable=False),
        sa.Column("height", sa.Integer(), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("original_path", sa.String(500), nullable=False),
        sa.Column("display_path", sa.String(500), nullable=False),
        sa.Column("exif_present", sa.Boolean(), nullable=False),
        sa.Column("exif_make", sa.String(100), nullable=True),
        sa.Column("exif_model", sa.String(100), nullable=True),
        sa.Column("exif_software", sa.String(100), nullable=True),
        sa.Column("exif_datetime", sa.String(100), nullable=True),
        sa.Column("exif_gps_lat", sa.Float(), nullable=True),
        sa.Column("exif_gps_lon", sa.Float(), nullable=True),
        sa.Column("c2pa_marker", sa.Boolean(), nullable=False),
        sa.Column("extra_json", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_image_assets_id", "image_assets", ["id"])
    op.create_index("ix_image_assets_user_id", "image_assets", ["user_id"])
    op.create_index("ix_image_assets_sha256", "image_assets", ["sha256"])
    op.create_index("ix_image_assets_dhash", "image_assets", ["dhash"])


def downgrade() -> None:
    if "image_assets" in sa.inspect(op.get_bind()).get_table_names():
        op.drop_table("image_assets")
