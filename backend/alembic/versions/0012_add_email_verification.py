"""add email verification fields

Revision ID: 0012
Revises: 0011
Create Date: 2026-05-06
"""
from alembic import op
import sqlalchemy as sa

revision = "0012_email_verification"
down_revision = "0011_cold_email_type"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("is_verified", sa.Boolean(), nullable=False, server_default="false"))
    op.add_column("users", sa.Column("verification_token", sa.String(255), nullable=True))
    op.add_column("users", sa.Column("verification_token_expiry", sa.DateTime(timezone=True), nullable=True))
    op.create_unique_constraint("uq_users_verification_token", "users", ["verification_token"])
    op.create_index("ix_users_verification_token", "users", ["verification_token"])


def downgrade() -> None:
    op.drop_index("ix_users_verification_token", table_name="users")
    op.drop_constraint("uq_users_verification_token", "users", type_="unique")
    op.drop_column("users", "verification_token_expiry")
    op.drop_column("users", "verification_token")
    op.drop_column("users", "is_verified")
