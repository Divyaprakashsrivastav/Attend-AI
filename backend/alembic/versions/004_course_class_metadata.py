"""Add class metadata columns to courses.

Revision ID: 004_course_class_metadata
Revises: 003_attendance_sessions
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "004_course_class_metadata"
down_revision: Union[str, None] = "003_attendance_sessions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "courses",
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
    )
    op.add_column(
        "courses",
        sa.Column("department", sa.String(length=100), nullable=False, server_default=""),
    )
    op.add_column(
        "courses",
        sa.Column("status", sa.String(length=20), nullable=False, server_default="active"),
    )
    op.add_column(
        "courses",
        sa.Column("color", sa.String(length=20), nullable=False, server_default="violet"),
    )
    op.add_column(
        "courses",
        sa.Column("classroom_id", sa.String(length=50), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("courses", "classroom_id")
    op.drop_column("courses", "color")
    op.drop_column("courses", "status")
    op.drop_column("courses", "department")
    op.drop_column("courses", "description")
