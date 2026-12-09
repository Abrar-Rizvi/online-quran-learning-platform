"""Store the fee agreed at enrollment creation.

Revision ID: 0eacb89321ad
Revises: d84f1b6a2c90
"""

from alembic import op

revision = "0eacb89321ad"
down_revision = "d84f1b6a2c90"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE enrollments
            ADD COLUMN IF NOT EXISTS fee NUMERIC(10, 2),
            ADD COLUMN IF NOT EXISTS currency VARCHAR(3)
    """)
    op.execute("""
        UPDATE enrollments AS enrollment
        SET fee = COALESCE(enrollment.fee, plan.fee),
            currency = COALESCE(enrollment.currency, plan.currency)
        FROM course_plans AS plan
        WHERE enrollment.course_plan_id = plan.id
          AND (enrollment.fee IS NULL OR enrollment.currency IS NULL)
    """)
    op.execute("""
        ALTER TABLE enrollments
            ALTER COLUMN fee SET NOT NULL,
            ALTER COLUMN currency SET NOT NULL
    """)


def downgrade() -> None:
    op.drop_column("enrollments", "currency")
    op.drop_column("enrollments", "fee")
