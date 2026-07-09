"""face registration fields

Revision ID: 010_face_registration
Revises: 009_notifications
Create Date: 2026-07-04 15:45:00.000000
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "010_face_registration"
down_revision = "009_notifications"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("students", sa.Column("face_registered_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("students", sa.Column("face_embedding", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("students", "face_embedding")
    op.drop_column("students", "face_registered_at")
