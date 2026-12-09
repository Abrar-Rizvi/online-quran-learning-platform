from collections import defaultdict
from collections.abc import Iterable
from typing import TypeVar

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import func
from sqlmodel import Session, select

from ..audit import write_audit
from ..auth import AdminPrincipal, get_current_admin, require_roles
from ..db import get_session
from ..models import CoursePlan, Enrollment
from ..schemas.admin_fee_plan import AdminFeePlanRead, AdminFeePlanUpdate

router = APIRouter(
    prefix="/admin/fee-plans",
    tags=["admin"],
    dependencies=[Depends(require_roles("owner"))],
)

T = TypeVar("T")


def _uniform(values: Iterable[T]) -> T | None:
    unique = set(values)
    return next(iter(unique)) if len(unique) == 1 else None


def _values(plans: list[CoursePlan]):
    return (
        {str(plan.id): plan.fee for plan in plans},
        {str(plan.id): plan.currency for plan in plans},
        {str(plan.id): plan.is_active for plan in plans},
    )


def _audit_values(plans: list[CoursePlan]) -> dict:
    fees, currencies, visibility = _values(plans)
    return {
        "days_per_week": plans[0].days_per_week,
        "fee": f"{fee:.2f}" if (fee := _uniform(fees.values())) is not None else {
            plan_id: f"{value:.2f}" for plan_id, value in fees.items()
        },
        "currency": currency if (currency := _uniform(currencies.values())) is not None else currencies,
        "is_active": active if (active := _uniform(visibility.values())) is not None else visibility,
    }


def _summaries(session: Session, days_per_week: int | None = None) -> list[AdminFeePlanRead]:
    query = (
        select(CoursePlan, func.count(Enrollment.id))
        .outerjoin(Enrollment, Enrollment.course_plan_id == CoursePlan.id)
        .group_by(CoursePlan.id)
        .order_by(CoursePlan.days_per_week, CoursePlan.id)
    )
    if days_per_week is not None:
        query = query.where(CoursePlan.days_per_week == days_per_week)

    by_days: dict[int, list[tuple[CoursePlan, int]]] = defaultdict(list)
    for plan, enrollment_count in session.exec(query):
        by_days[plan.days_per_week].append((plan, enrollment_count))

    summaries = []
    for days, rows in by_days.items():
        fees, currencies, visibility = _values([plan for plan, _ in rows])
        fee = _uniform(fees.values())
        currency = _uniform(currencies.values())
        active = _uniform(visibility.values())
        summaries.append(AdminFeePlanRead(
            days_per_week=days,
            fee=fee,
            currency=currency,
            is_active=active,
            course_plan_count=len(rows),
            enrollment_count=sum(count for _, count in rows),
            inconsistent=fee is None or currency is None or active is None,
        ))
    return summaries


@router.get("", response_model=list[AdminFeePlanRead])
def list_fee_plans(session: Session = Depends(get_session)) -> list[AdminFeePlanRead]:
    return _summaries(session)


@router.patch("/{days_per_week}", response_model=AdminFeePlanRead)
def update_fee_plan(
    days_per_week: int,
    payload: AdminFeePlanUpdate,
    request: Request,
    principal: AdminPrincipal = Depends(get_current_admin),
    session: Session = Depends(get_session),
) -> AdminFeePlanRead:
    # Serialize edits across schedules so concurrent hides cannot both remove the last plan.
    plans = session.exec(select(CoursePlan).order_by(CoursePlan.id).with_for_update()).all()
    selected = [plan for plan in plans if plan.days_per_week == days_per_week]
    if not selected:
        raise HTTPException(status_code=404, detail="No course plans use this schedule")
    if payload.is_active is False and not any(
        plan.is_active for plan in plans if plan.days_per_week != days_per_week
    ):
        raise HTTPException(status_code=400, detail="Keep at least one plan visible on the website.")

    before = _audit_values(selected)
    changes = payload.model_dump(exclude_unset=True)
    for plan in selected:
        plan.sqlmodel_update(changes)

    after = _audit_values(selected)
    if before != after:
        write_audit(session, principal, "fee_plan.update", "fee_plan", str(days_per_week), before, after, request)

    result = _summaries(session, days_per_week)[0]
    session.commit()
    return result
