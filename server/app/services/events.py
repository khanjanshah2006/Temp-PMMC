from datetime import date

from psycopg.rows import class_row

from app.core import database
from app.models.event import Event


def find_events(start: date, end: date | None) -> list[Event]:
    """Events with at least one day from start to end, and the fests they are in."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Event)).execute(
            """
            select id, name, venue, is_fest, parent_event_id, starts_on, ends_on, start_time, end_time,
                array(
                    select members.name from team.event_coverage join team.members on members.id = member_id
                    where event_id = events.id order by members.name
                ) as covering
            from team.events
            where ends_on >= %s and starts_on <= coalesce(%s, 'infinity'::date)
            order by starts_on, start_time nulls first, id
            """,
            [start, end],
        ).fetchall()
