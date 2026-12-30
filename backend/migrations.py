
from pymongo import ASCENDING, DESCENDING


async def run_migrations(db):
    """Create and maintain required MongoDB indexes."""

    await db.errors.create_index(
        [("created_at", DESCENDING)],
        name="errors_created_at_desc",
    )

    await db.events.create_index(
        [("date", ASCENDING)],
        name="events_date_asc",
    )
