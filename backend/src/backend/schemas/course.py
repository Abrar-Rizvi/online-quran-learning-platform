from decimal import Decimal
from typing import Optional

from sqlmodel import SQLModel

from ..models.course_plan import PlanType


class CourseRead(SQLModel):
    model_config = {"from_attributes": True}

    id: int
    name: str
    slug: str
    description: Optional[str] = None
    category: Optional[str] = None
    image_path: str | None = None


class CoursePlanRead(SQLModel):
    model_config = {"from_attributes": True}

    id: int
    days_per_week: int
    plan_type: PlanType
    fee: Decimal
    currency: str


class CoursePlanOfferRead(CoursePlanRead):
    price_version: str


class FeePlanRead(CoursePlanOfferRead):
    course_id: int


class CourseDetail(CourseRead):
    course_plans: list[CoursePlanOfferRead] = []
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    seo_content: Optional[str] = None
