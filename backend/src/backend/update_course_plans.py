"""Apply the six-plan price list to every course. Pass --dry-run to preview changes."""

import argparse
from decimal import Decimal

from sqlmodel import Session, select

from .db import engine
from .models import Course, CoursePlan
from .models.course_plan import PlanType

PLANS: tuple[tuple[int, PlanType, Decimal], ...] = (
    (2, "standard", Decimal("35.00")),
    (3, "standard", Decimal("46.00")),
    (4, "standard", Decimal("54.00")),
    (5, "standard", Decimal("66.00")),
    (6, "standard", Decimal("77.00")),
    (2, "weekend", Decimal("45.00")),
)


def apply_course_plans(session: Session, *, dry_run: bool = False, update_existing: bool = True) -> tuple[int, int]:
    course_query = select(Course.id).order_by(Course.id)
    plan_query = select(CoursePlan).order_by(CoursePlan.id)
    if not dry_run:
        # Serialize seed runs, then use the same plan lock order as admin fee edits.
        course_query = course_query.with_for_update()
        plan_query = plan_query.with_for_update()

    course_ids = session.exec(course_query).all()
    existing = {(plan.course_id, plan.days_per_week, plan.plan_type): plan for plan in session.exec(plan_query)}
    inserted = updated = 0
    for course_id in course_ids:
        for days, plan_type, fee in PLANS:
            plan = existing.get((course_id, days, plan_type))
            if plan is None:
                print(f"Insert course {course_id}, {days} days, {plan_type}: USD {fee:.2f}")
                inserted += 1
                if not dry_run:
                    session.add(CoursePlan(course_id=course_id, days_per_week=days, plan_type=plan_type, fee=fee, currency="USD"))
            elif update_existing and (plan.fee != fee or plan.currency != "USD"):
                print(f"Update course {course_id}, {days} days, {plan_type} (plan {plan.id}): "
                      f"{plan.currency} {plan.fee:.2f} -> USD {fee:.2f}")
                updated += 1
                if not dry_run:
                    plan.fee = fee
                    plan.currency = "USD"

    if not dry_run:
        session.commit()
    return inserted, updated


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Print changes without writing them")
    args = parser.parse_args()
    with Session(engine) as session:
        inserted, updated = apply_course_plans(session, dry_run=args.dry_run)
    prefix = "Would change" if args.dry_run else "Changed"
    print(f"{prefix}: {inserted} insert(s), {updated} update(s).")


if __name__ == "__main__":
    main()
