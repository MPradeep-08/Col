"""
Alembic migration script for normalized skills and composite index.
"""
from alembic import op
import sqlalchemy as sa

def upgrade():
    # 1. Create skills table
    op.create_table(
        'skills',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('name', sa.String(), unique=True, index=True)
    )

    # 2. Create candidate_skills join table
    op.create_table(
        'candidate_skills',
        sa.Column('candidate_id', sa.Integer(), sa.ForeignKey('candidates.id'), primary_key=True),
        sa.Column('skill_id', sa.Integer(), sa.ForeignKey('skills.id'), primary_key=True)
    )

    # 3. Add composite index to Interviews
    op.create_index('idx_candidate_score', 'interviews', ['candidate_id', 'score'])

    # 4. Create Audit Logs table
    op.create_table(
        'audit_logs',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('action', sa.String()),
        sa.Column('target_entity', sa.String()),
        sa.Column('target_id', sa.Integer()),
        sa.Column('timestamp', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('metadata_json', sa.Text(), nullable=True)
    )

    # 5. Create Password Reset Tokens table
    op.create_table(
        'password_reset_tokens',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('token_hash', sa.String(), unique=True, index=True),
        sa.Column('expires_at', sa.DateTime()),
        sa.Column('used_at', sa.DateTime(), nullable=True)
    )

def downgrade():
    op.drop_table('password_reset_tokens')
    op.drop_table('audit_logs')
    op.drop_index('idx_candidate_score', 'interviews')
    op.drop_table('candidate_skills')
    op.drop_table('skills')
