"""Add new feature analysis types and saved_cv share_token

Revision ID: 0010_new_features
Revises: 0009_add_composite_indexes
Create Date: 2026-05-02
"""

import sqlalchemy as sa
from alembic import op

revision = "0010_new_features"
down_revision = "0009_add_composite_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # New AnalysisType enum values
    op.execute("ALTER TYPE analysistype ADD VALUE IF NOT EXISTS 'ats_scan'")
    op.execute("ALTER TYPE analysistype ADD VALUE IF NOT EXISTS 'followup_email'")
    op.execute("ALTER TYPE analysistype ADD VALUE IF NOT EXISTS 'offer_comparison'")
    op.execute("ALTER TYPE analysistype ADD VALUE IF NOT EXISTS 'linkedin_optimize'")

    # Share token for SavedCV
    op.add_column("saved_cvs", sa.Column("share_token", sa.String(64), nullable=True))
    op.create_index("ix_saved_cvs_share_token", "saved_cvs", ["share_token"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_saved_cvs_share_token", table_name="saved_cvs")
    op.drop_column("saved_cvs", "share_token")
    # PostgreSQL does not support removing enum values
