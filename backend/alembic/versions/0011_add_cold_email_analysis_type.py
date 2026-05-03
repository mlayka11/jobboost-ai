"""Add cold_email analysis type

Revision ID: 0011_cold_email_type
Revises: 0010_new_features
Create Date: 2026-05-03
"""

from alembic import op

revision = "0011_cold_email_type"
down_revision = "0010_new_features"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TYPE analysistype ADD VALUE IF NOT EXISTS 'cold_email'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values
    pass
