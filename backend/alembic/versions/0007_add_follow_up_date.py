"""add follow_up_date to applications

Revision ID: 0007_add_follow_up_date
Revises: 0006_add_refresh_token_hash
Create Date: 2026-04-30
"""
from alembic import op
import sqlalchemy as sa

revision = '0007_add_follow_up_date'
down_revision = '0006_add_refresh_token_hash'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('applications', sa.Column('follow_up_date', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('applications', 'follow_up_date')
