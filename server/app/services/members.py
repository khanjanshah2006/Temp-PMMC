from psycopg.rows import class_row

from app.core import database
from app.models.member import Member


def find_members() -> list[Member]:
    """The active members. Past members stay on their events but cannot be chosen for new ones."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Member)).execute(
            "select id, name from team.members where left_at is null order by name"
        ).fetchall()
