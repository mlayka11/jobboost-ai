"""add saved_cvs table

Revision ID: 0003_add_saved_cvs
Revises: 0002_add_reset_token
Create Date: 2026-04-29
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '0003_add_saved_cvs'
down_revision = '0002_add_reset_token'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'saved_cvs',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('data', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_saved_cvs_id', 'saved_cvs', ['id'])
    op.create_index('ix_saved_cvs_user_id', 'saved_cvs', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_saved_cvs_user_id', table_name='saved_cvs')
    op.drop_index('ix_saved_cvs_id', table_name='saved_cvs')
    op.drop_table('saved_cvs')
