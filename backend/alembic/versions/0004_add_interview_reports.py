"""add interview_reports table

Revision ID: 0004_add_interview_reports
Revises: 0003_add_saved_cvs
Create Date: 2026-04-29
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '0004_add_interview_reports'
down_revision = '0003_add_saved_cvs'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'interview_reports',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('company_name', sa.String(255), nullable=False),
        sa.Column('job_title', sa.String(255), nullable=False),
        sa.Column('questions', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('difficulty', sa.String(20), nullable=True),
        sa.Column('outcome', sa.String(50), nullable=True),
        sa.Column('interview_date', sa.Date(), nullable=True),
        sa.Column('is_anonymous', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_interview_reports_id', 'interview_reports', ['id'])
    op.create_index('ix_interview_reports_user_id', 'interview_reports', ['user_id'])
    op.create_index('ix_interview_reports_company_name', 'interview_reports', ['company_name'])
    op.create_index('ix_interview_reports_job_title', 'interview_reports', ['job_title'])


def downgrade() -> None:
    op.drop_index('ix_interview_reports_job_title', 'interview_reports')
    op.drop_index('ix_interview_reports_company_name', 'interview_reports')
    op.drop_index('ix_interview_reports_user_id', 'interview_reports')
    op.drop_index('ix_interview_reports_id', 'interview_reports')
    op.drop_table('interview_reports')
