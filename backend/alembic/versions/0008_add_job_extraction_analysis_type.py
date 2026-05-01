"""add job_extraction to analysistype enum

Revision ID: 0008_add_job_extraction_analysis_type
Revises: 0007_add_follow_up_date
Create Date: 2026-05-02
"""
from alembic import op

revision = '0008_add_job_extraction'
down_revision = '0007_add_follow_up_date'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TYPE analysistype ADD VALUE IF NOT EXISTS 'job_extraction'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values
    pass
