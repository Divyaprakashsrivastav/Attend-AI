"""Attendance risk verification table.

Revision ID: 005_attendance_verifications
Revises: 004_course_class_metadata
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "005_attendance_verifications"
down_revision: Union[str, None] = "004_course_class_metadata"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "attendance_verifications",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("attendance_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("risk_score", sa.Integer(), nullable=False),
        sa.Column("confidence", sa.Integer(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["attendance_id"],
            ["attendance_records.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "attendance_id",
            name="uq_attendance_verifications_attendance_id",
        ),
    )
    op.create_index(
        "ix_attendance_verifications_attendance_id",
        "attendance_verifications",
        ["attendance_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_attendance_verifications_attendance_id",
        table_name="attendance_verifications",
    )
    op.drop_table("attendance_verifications")
