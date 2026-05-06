"""add signup verification columns

Revision ID: 0012_add_signup_verification
Revises: 0011_cold_email_type
Create Date: 2026-05-06
"""

from alembic import op
import sqlalchemy as sa

revision = '0012_add_signup_verification'
down_revision = '0011_cold_email_type'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('is_verified', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('users', sa.Column('verification_code_hash', sa.String(64), nullable=True))
    op.add_column('users', sa.Column('verification_code_expiry', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'verification_code_expiry')
    op.drop_column('users', 'verification_code_hash')
    op.drop_column('users', 'is_verified')