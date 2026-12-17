from decimal import Decimal
from typing import Self

from pydantic import StrictBool, field_validator, model_validator
from sqlmodel import Field, SQLModel

from ..models.course_plan import PlanType


class AdminFeePlanRead(SQLModel):
    days_per_week: int
    plan_type: PlanType
    # A mixed value is reported as null instead of picking one course's setting.
    fee: Decimal | None
    currency: str | None
    is_active: bool | None
    course_plan_count: int
    enrollment_count: int
    inconsistent: bool


class AdminFeePlanUpdate(SQLModel):
    model_config = {"extra": "forbid"}

    fee: Decimal | None = Field(default=None, gt=0, le=10000, decimal_places=2)
    is_active: StrictBool | None = None

    @field_validator("fee", "is_active")
    @classmethod
    def reject_null(cls, value: Decimal | bool | None) -> Decimal | bool:
        if value is None:
            raise ValueError("Must supply a value or omit this field")
        if isinstance(value, Decimal) and value.as_tuple().exponent < -2:
            raise ValueError("Use at most two decimal places")
        return value

    @model_validator(mode="after")
    def require_change(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("Provide a fee or a visibility setting")
        return self
