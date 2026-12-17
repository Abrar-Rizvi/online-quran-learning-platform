"""Distinguish standard and weekend course plans."""

import sqlalchemy as sa
from alembic import op

revision = "f392c84b5e61"
down_revision = "a4aafb170b29"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("course_plans", sa.Column("plan_type", sa.String(), nullable=False, server_default="standard"))
    op.execute("UPDATE course_plans SET plan_type = 'weekend' WHERE days_per_week = 2")
    op.create_check_constraint("ck_course_plans_plan_type", "course_plans", "plan_type IN ('standard', 'weekend')")
    op.drop_constraint("uq_course_plans_course_days", "course_plans", type_="unique")
    op.create_unique_constraint(
        "uq_course_plans_course_days_type", "course_plans", ["course_id", "days_per_week", "plan_type"]
    )


def downgrade() -> None:
    # Once both 2-day plans exist, the old schema cannot represent them without data loss.
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM course_plans GROUP BY course_id, days_per_week HAVING COUNT(*) > 1) THEN
                RAISE EXCEPTION 'Cannot downgrade: courses have multiple plans for the same day count.';
            END IF;
        END $$;
    """)
    op.create_unique_constraint("uq_course_plans_course_days", "course_plans", ["course_id", "days_per_week"])
    op.drop_constraint("uq_course_plans_course_days_type", "course_plans", type_="unique")
    op.drop_constraint("ck_course_plans_plan_type", "course_plans", type_="check")
    op.drop_column("course_plans", "plan_type")
