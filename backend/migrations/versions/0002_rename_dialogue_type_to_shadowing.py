"""rename lesson type dialogue to shadowing

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-25 15:30:00
"""
from alembic import op

revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_constraint('ck_lessons_type', 'lessons', type_='check')
    op.execute("UPDATE lessons SET type = 'shadowing' WHERE type = 'dialogue'")
    op.create_check_constraint(
        'ck_lessons_type',
        'lessons',
        "type IN ('shadowing', 'reading', 'writing', 'mission', 'review')",
    )


def downgrade() -> None:
    op.drop_constraint('ck_lessons_type', 'lessons', type_='check')
    op.execute("UPDATE lessons SET type = 'dialogue' WHERE type = 'shadowing'")
    op.create_check_constraint(
        'ck_lessons_type',
        'lessons',
        "type IN ('dialogue', 'reading', 'writing', 'mission', 'review')",
    )
