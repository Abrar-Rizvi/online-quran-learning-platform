from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .image_alt import ImageAltCreate

PageStatus = Literal["draft", "published"]


class PageWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=200)
    intro: str = Field(min_length=1, max_length=600)
    body: str = Field(min_length=1, max_length=40_000)
    image_path: str = Field(min_length=1, max_length=2048)
    image_alt: str = Field(min_length=1, max_length=125)
    image_caption: str = Field(max_length=300)
    meta_title: str = Field(max_length=70)
    meta_description: str = Field(max_length=160)
    status: PageStatus

    @field_validator("image_path")
    @classmethod
    def normalize_image_path(cls, value: str) -> str:
        return ImageAltCreate.validate_path(value)

    @field_validator("*")
    @classmethod
    def reject_null_character(cls, value: str) -> str:
        if "\0" in value:
            raise ValueError("Text cannot contain a null character.")
        return value


class PageSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    slug: str
    title: str
    updated_at: datetime


class PublicPage(PageSummary):
    intro: str
    body: str
    image_path: str
    image_alt: str
    image_caption: str
    meta_title: str
    meta_description: str


class AdminPageSummary(PageSummary):
    id: int
    status: PageStatus


class AdminPage(PublicPage, AdminPageSummary):
    page_type: Literal["state"]
    sort_order: int
    created_at: datetime
