"""Add composite indexes for common query patterns

Revision ID: 0009_add_composite_indexes
Revises: 0008_add_job_extraction
Create Date: 2026-05-02
"""

from alembic import op

revision = "0009_add_composite_indexes"
down_revision = "0008_add_job_extraction"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # analyses: (user_id, created_at DESC) — used by history, stats, CV score chart
    op.create_index(
        "ix_analyses_user_id_created_at",
        "analyses",
        ["user_id", "created_at"],
    )
    # analyses: (user_id, analysis_type) — used by stats and skill-gaps aggregation
    op.create_index(
        "ix_analyses_user_id_type",
        "analyses",
        ["user_id", "analysis_type"],
    )
    # documents: (owner_id, created_at DESC) — used by document list endpoint
    op.create_index(
        "ix_documents_owner_id_created_at",
        "documents",
        ["owner_id", "created_at"],
    )
    # applications: (user_id, status) — used by Kanban board and status filter
    op.create_index(
        "ix_applications_user_id_status",
        "applications",
        ["user_id", "status"],
    )


def downgrade() -> None:
    op.drop_index("ix_analyses_user_id_created_at", table_name="analyses")
    op.drop_index("ix_analyses_user_id_type", table_name="analyses")
    op.drop_index("ix_documents_owner_id_created_at", table_name="documents")
    op.drop_index("ix_applications_user_id_status", table_name="applications")
