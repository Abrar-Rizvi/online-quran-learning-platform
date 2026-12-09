"""Allow the owner to hide course plans.

Revision ID: a4aafb170b29
Revises: 0eacb89321ad
"""

from alembic import op

revision = "a4aafb170b29"
down_revision = "0eacb89321ad"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE course_plans
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true
    """)


def downgrade() -> None:
    op.drop_column("course_plans", "is_active")
