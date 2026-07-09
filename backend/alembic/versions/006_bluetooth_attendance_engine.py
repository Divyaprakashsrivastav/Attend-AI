"""Bluetooth attendance eligibility tables.

Revision ID: 006_bluetooth_attendance_engine
Revises: 005_attendance_verifications
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "006_bluetooth_attendance_engine"
down_revision: Union[str, None] = "005_attendance_verifications"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "bluetooth_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("institution_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="IDLE"),
        sa.Column("beacon_name", sa.String(length=120), nullable=False),
        sa.Column("session_uuid", sa.String(length=64), nullable=False),
        sa.Column("nonce", sa.String(length=64), nullable=False),
        sa.Column("nonce_expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("payload_signature", sa.String(length=128), nullable=False),
        sa.Column("rssi_threshold", sa.Integer(), nullable=False, server_default="-70"),
        sa.Column("tx_power", sa.Integer(), nullable=True),
        sa.Column("range_meters", sa.Integer(), nullable=True),
        sa.Column("broadcast_started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("broadcast_ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("metadata", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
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
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id", name="uq_bluetooth_sessions_session_id"),
    )
    op.create_index(
        "ix_bluetooth_sessions_institution_id",
        "bluetooth_sessions",
        ["institution_id"],
    )
    op.create_index(
        "ix_bluetooth_sessions_session_id",
        "bluetooth_sessions",
        ["session_id"],
        unique=True,
    )

    op.create_table(
        "bluetooth_detections",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("bluetooth_session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("attendance_session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("student_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("device_name", sa.String(length=120), nullable=True),
        sa.Column("device_identifier", sa.String(length=255), nullable=True),
        sa.Column("rssi", sa.Integer(), nullable=False),
        sa.Column("tx_power", sa.Integer(), nullable=True),
        sa.Column("estimated_distance_meters", sa.Float(), nullable=True),
        sa.Column("matched_beacon", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("eligible", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("payload", postgresql.JSONB(), nullable=True),
        sa.Column("detected_at", sa.DateTime(timezone=True), nullable=False),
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
        sa.ForeignKeyConstraint(
            ["bluetooth_session_id"],
            ["bluetooth_sessions.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["attendance_session_id"],
            ["attendance_sessions.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["student_id"], ["students.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_bluetooth_detections_bluetooth_session_id",
        "bluetooth_detections",
        ["bluetooth_session_id"],
    )
    op.create_index(
        "ix_bluetooth_detections_attendance_session_id",
        "bluetooth_detections",
        ["attendance_session_id"],
    )
    op.create_index(
        "ix_bluetooth_detections_student_id",
        "bluetooth_detections",
        ["student_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_bluetooth_detections_student_id",
        table_name="bluetooth_detections",
    )
    op.drop_index(
        "ix_bluetooth_detections_attendance_session_id",
        table_name="bluetooth_detections",
    )
    op.drop_index(
        "ix_bluetooth_detections_bluetooth_session_id",
        table_name="bluetooth_detections",
    )
    op.drop_table("bluetooth_detections")
    op.drop_index("ix_bluetooth_sessions_session_id", table_name="bluetooth_sessions")
    op.drop_index(
        "ix_bluetooth_sessions_institution_id",
        table_name="bluetooth_sessions",
    )
    op.drop_table("bluetooth_sessions")
