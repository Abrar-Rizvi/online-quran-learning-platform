from datetime import datetime

from sqlalchemy import CheckConstraint, Column, Index, Text
from sqlmodel import Field, SQLModel, UniqueConstraint

from .student import utcnow


class Page(SQLModel, table=True):
    __tablename__ = "pages"
    __table_args__ = (
        UniqueConstraint("slug", name="uq_pages_slug"),
        CheckConstraint("status IN ('draft','published')", name="ck_pages_status"),
        Index("ix_pages_type_status_order", "page_type", "status", "sort_order"),
    )

    id: int | None = Field(default=None, primary_key=True)
    slug: str = Field(max_length=200)
    title: str = Field(max_length=200)
    intro: str = Field(max_length=600)
    body: str = Field(sa_column=Column(Text, nullable=False))
    image_path: str = Field(max_length=2048)
    image_alt: str = Field(max_length=125)
    image_caption: str = Field(default="", max_length=300)
    meta_title: str = Field(default="", max_length=70)
    meta_description: str = Field(default="", max_length=160)
    page_type: str = Field(default="state")
    sort_order: int = Field(default=0)
    status: str = Field(default="draft")
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)
