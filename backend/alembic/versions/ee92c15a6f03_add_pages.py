"""Add editable state landing pages."""

import sqlalchemy as sa
from alembic import op

revision = "ee92c15a6f03"
down_revision = "f392c84b5e61"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "pages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(200), nullable=False),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("intro", sa.String(600), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("image_path", sa.String(2048), nullable=False),
        sa.Column("image_alt", sa.String(125), nullable=False),
        sa.Column("image_caption", sa.String(300), nullable=False),
        sa.Column("meta_title", sa.String(70), nullable=False),
        sa.Column("meta_description", sa.String(160), nullable=False),
        sa.Column("page_type", sa.String(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("slug", name="uq_pages_slug"),
        sa.CheckConstraint("status IN ('draft','published')", name="ck_pages_status"),
    )
    op.create_index("ix_pages_type_status_order", "pages", ["page_type", "status", "sort_order"])


def downgrade() -> None:
    op.drop_index("ix_pages_type_status_order", table_name="pages")
    op.drop_table("pages")
