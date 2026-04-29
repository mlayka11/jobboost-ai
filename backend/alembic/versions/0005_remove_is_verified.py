"""remove is_verified column from users

Revision ID: 0005_remove_is_verified
Revises: 0004_add_interview_reports
Create Date: 2026-04-29
"""
from alembic import op
import sqlalchemy as sa

revision = '0005_remove_is_verified'
down_revision = '0004_add_interview_reports'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_column('users', 'is_verified')


def downgrade() -> None:
    op.add_column(
        'users',
        sa.Column('is_verified', sa.Boolean(), nullable=False, server_default='false'),
    )
