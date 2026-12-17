"""Insert missing plans without overwriting existing fees or visibility.

Run with ``uv run python -m backend.seed_course_plans``.
"""

from sqlmodel import Session

from .db import engine
from .update_course_plans import apply_course_plans


def main() -> None:
    with Session(engine) as session:
        inserted, _ = apply_course_plans(session, update_existing=False)
    print(f"Inserted {inserted} course plan(s).")


if __name__ == "__main__":
    main()
