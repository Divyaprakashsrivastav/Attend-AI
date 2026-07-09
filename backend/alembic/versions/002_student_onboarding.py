"""Student onboarding migration.

Revision ID: 002_student_onboarding
Revises: 001_auth_tables
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "002_student_onboarding"
down_revision: Union[str, None] = "001_auth_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("students", sa.Column("department", sa.String(length=100), nullable=True))
    op.add_column("students", sa.Column("batch", sa.String(length=50), nullable=True))
    op.add_column(
        "students",
        sa.Column("emergency_contact_name", sa.String(length=100), nullable=True),
    )
    op.add_column(
        "students",
        sa.Column("emergency_contact_phone", sa.String(length=50), nullable=True),
    )
    op.add_column(
        "students",
        sa.Column(
            "onboarding_completed",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "students",
        sa.Column(
            "profile_completed",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "students",
        sa.Column(
            "face_registered",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )

    op.create_table(
        "registered_devices",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("student_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("fingerprint", sa.String(length=128), nullable=False),
        sa.Column("browser", sa.String(length=100), nullable=False),
        sa.Column("platform", sa.String(length=100), nullable=False),
        sa.Column("user_agent", sa.Text(), nullable=True),
        sa.Column(
            "is_active",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["student_id"], ["students.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "student_id",
            "fingerprint",
            name="uq_registered_devices_student_fingerprint",
        ),
    )
    op.create_index(
        "ix_registered_devices_student_id",
        "registered_devices",
        ["student_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_registered_devices_student_id", table_name="registered_devices")
    op.drop_table("registered_devices")
    op.drop_column("students", "face_registered")
    op.drop_column("students", "profile_completed")
    op.drop_column("students", "onboarding_completed")
    op.drop_column("students", "emergency_contact_phone")
    op.drop_column("students", "emergency_contact_name")
    op.drop_column("students", "batch")
    op.drop_column("students", "department")
