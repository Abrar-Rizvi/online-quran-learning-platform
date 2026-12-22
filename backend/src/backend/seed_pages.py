"""Insert missing state pages with `python -m backend.seed_pages`."""

import json
from pathlib import Path

from sqlalchemy.dialects.postgresql import insert
from sqlmodel import Session

from .db import engine
from .models import Page
from .schemas.page import PageWrite

DATA_FILE = Path(__file__).resolve().parents[2] / "seed_data" / "state_pages.json"


def seed_pages(session: Session) -> int:
    rows = []
    for position, entry in enumerate(json.loads(DATA_FILE.read_text(encoding="utf-8")), start=1):
        state = entry["state"]
        key = state.lower().replace(" ", "-")
        content = PageWrite(
            **{field: value for field, value in entry.items() if field != "state"},
            title=f"Online Quran Classes in {state}",
            image_path=f"/images/states/online-quran-classes-{key}.webp",
            status="published",
        )
        rows.append({
            **content.model_dump(),
            "slug": f"online-quran-classes-in-{key}",
            "page_type": "state",
            "sort_order": position,
        })

    statement = insert(Page).values(rows).on_conflict_do_nothing(index_elements=["slug"])
    inserted = session.execute(statement.returning(Page.id)).scalars().all()
    session.commit()
    return len(inserted)


if __name__ == "__main__":
    with Session(engine) as session:
        print(f"Inserted {seed_pages(session)} state pages.")
