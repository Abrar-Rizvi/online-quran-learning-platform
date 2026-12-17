from decimal import Decimal
from hashlib import sha256
from typing import Literal, Optional

from sqlalchemy import String, true
from sqlmodel import CheckConstraint, Field, Relationship, SQLModel, UniqueConstraint

PlanType = Literal["standard", "weekend"]


class CoursePlan(SQLModel, table=True):
    __tablename__ = "course_plans"
    __table_args__ = (
        UniqueConstraint(
            "course_id",
            "days_per_week",
            "plan_type",
            name="uq_course_plans_course_days_type",
        ),
        CheckConstraint("plan_type IN ('standard', 'weekend')", name="ck_course_plans_plan_type"),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    days_per_week: int = Field(ge=1, le=7)
    plan_type: PlanType = Field(default="standard", sa_type=String, sa_column_kwargs={"server_default": "standard"})
    fee: Decimal = Field(max_digits=10, decimal_places=2)
    currency: str = Field(default="USD", max_length=3)
    is_active: bool = Field(default=True, sa_column_kwargs={"server_default": true()})

    @property
    def price_version(self) -> str:
        """A precondition for the displayed price, never a client-supplied fee."""
        return sha256(f"{self.id}:{self.currency}:{self.fee:.2f}".encode()).hexdigest()

    course: "Course" = Relationship(back_populates="course_plans")
    enrollments: list["Enrollment"] = Relationship(back_populates="course_plan")
