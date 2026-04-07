"""add composite indexes and cleanup candidate

Revision ID: 20240314_reliability
Revises: 
Create Date: 2026-03-14 21:20:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '20240314_reliability'
down_revision = None # Adjust this if you have a specific base revision
branch_labels = None
depends_on = None

def upgrade():
    # 1. Add composite indexes
    op.create_index('idx_candidate_user_job', 'candidates', ['user_id', 'job_id'], unique=False)
    op.create_index('idx_candidate_job_ranking', 'candidates', ['job_id', 'match_score'], unique=False)
    
    # 2. Remove deprecated column
    with op.batch_alter_table('candidates') as batch_op:
        batch_op.drop_column('extracted_skills')

def downgrade():
    with op.batch_alter_table('candidates') as batch_op:
        batch_op.add_column(sa.Column('extracted_skills', sa.TEXT(), nullable=True))
    
    op.drop_index('idx_candidate_job_ranking', table_name='candidates')
    op.drop_index('idx_candidate_user_job', table_name='candidates')
