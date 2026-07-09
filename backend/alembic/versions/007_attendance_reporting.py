"""Attendance reporting persistence updates.

Revision ID: 007_attendance_reporting
Revises: 006_bluetooth_attendance_engine
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "007_attendance_reporting"
down_revision: Union[str, None] = "006_bluetooth_attendance_engine"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "attendance_records",
        sa.Column("course_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "attendance_records",
        sa.Column("subject_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "attendance_records",
        sa.Column("teacher_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "attendance_records",
        sa.Column("joined_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_attendance_records_course_id", "attendance_records", ["course_id"])
    op.create_index("ix_attendance_records_subject_id", "attendance_records", ["subject_id"])
    op.create_index("ix_attendance_records_teacher_id", "attendance_records", ["teacher_id"])
    op.create_foreign_key(
        "fk_attendance_records_course_id",
        "attendance_records",
        "courses",
        ["course_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_foreign_key(
        "fk_attendance_records_subject_id",
        "attendance_records",
        "subjects",
        ["subject_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_foreign_key(
        "fk_attendance_records_teacher_id",
        "attendance_records",
        "teachers",
        ["teacher_id"],
        ["id"],
        ondelete="RESTRICT",
    )

    op.execute(
        """
        UPDATE attendance_records AS ar
        SET course_id = s.course_id,
            subject_id = s.subject_id,
            teacher_id = s.teacher_id,
            joined_at = COALESCE(ar.verified_at, ar.created_at)
        FROM attendance_sessions AS s
        WHERE ar.session_id = s.id
        """
    )

    op.alter_column("attendance_records", "course_id", nullable=False)
    op.alter_column("attendance_records", "subject_id", nullable=False)
    op.alter_column("attendance_records", "teacher_id", nullable=False)

    op.create_table(
        "attendance_summaries",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("institution_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("course_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("subject_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("teacher_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("class_name", sa.String(length=255), nullable=False),
        sa.Column("class_code", sa.String(length=50), nullable=False),
        sa.Column("subject_name", sa.String(length=255), nullable=False),
        sa.Column("teacher_name", sa.String(length=200), nullable=False),
        sa.Column("expected_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("present_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("absent_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("late_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("attendance_percentage", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.ForeignKeyConstraint(["institution_id"], ["institutions.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["session_id"], ["attendance_sessions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["subject_id"], ["subjects.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["teacher_id"], ["teachers.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id", name="uq_attendance_summaries_session_id"),
    )
    op.create_index("ix_attendance_summaries_institution_id", "attendance_summaries", ["institution_id"])
    op.create_index("ix_attendance_summaries_course_id", "attendance_summaries", ["course_id"])
    op.create_index("ix_attendance_summaries_subject_id", "attendance_summaries", ["subject_id"])
    op.create_index("ix_attendance_summaries_teacher_id", "attendance_summaries", ["teacher_id"])
    op.create_index("ix_attendance_summaries_session_id", "attendance_summaries", ["session_id"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_attendance_summaries_session_id", table_name="attendance_summaries")
    op.drop_index("ix_attendance_summaries_teacher_id", table_name="attendance_summaries")
    op.drop_index("ix_attendance_summaries_subject_id", table_name="attendance_summaries")
    op.drop_index("ix_attendance_summaries_course_id", table_name="attendance_summaries")
    op.drop_index("ix_attendance_summaries_institution_id", table_name="attendance_summaries")
    op.drop_table("attendance_summaries")

    op.drop_constraint("fk_attendance_records_teacher_id", "attendance_records", type_="foreignkey")
    op.drop_constraint("fk_attendance_records_subject_id", "attendance_records", type_="foreignkey")
    op.drop_constraint("fk_attendance_records_course_id", "attendance_records", type_="foreignkey")
    op.drop_index("ix_attendance_records_teacher_id", table_name="attendance_records")
    op.drop_index("ix_attendance_records_subject_id", table_name="attendance_records")
    op.drop_index("ix_attendance_records_course_id", table_name="attendance_records")
    op.drop_column("attendance_records", "joined_at")
    op.drop_column("attendance_records", "teacher_id")
    op.drop_column("attendance_records", "subject_id")
    op.drop_column("attendance_records", "course_id")
