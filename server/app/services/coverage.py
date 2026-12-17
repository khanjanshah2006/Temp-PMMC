"""Who is covering an event, and who is already busy at that time."""
from datetime import date, time

from fastapi import HTTPException
from psycopg import Connection
from psycopg.rows import class_row

from app.core import database
from app.models.event import Clash


def set_covering(connection: Connection, event_id: int, member_ids: list[int]) -> None:
    """Makes exactly these members cover the event. Someone who has left can stay on it, but not be added."""
    connection.execute(
        "delete from team.event_coverage where event_id = %s and member_id <> all(%s::bigint[])", [event_id, member_ids]
    )
    connection.execute(
        "insert into team.event_coverage select %s, id from team.members"
        " where id = any(%s::bigint[]) and left_at is null on conflict do nothing",
        [event_id, member_ids],
    )
    saved = connection.execute("select member_id from team.event_coverage where event_id = %s", [event_id]).fetchall()
    if len(saved) != len(set(member_ids)):
        raise HTTPException(422, "Someone you chose is no longer on the team")


def find_clashes(
    starts_on: date, ends_on: date, start_time: time | None, end_time: time | None, event_id: int | None
) -> list[Clash]:
    """Members covering another event at this time. An event over several days counts as busy all day."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Clash)).execute(
            """
            with times as (
                select id, name, starts_on, ends_on, start_time, end_time from team.events
                where deleted_at is null and not is_fest and id is distinct from %(event_id)s::bigint
                union all  -- the event being asked about, without an id
                select null, null, %(starts_on)s::date, %(ends_on)s::date, %(start_time)s::time, %(end_time)s::time
            ), busy as (
                select *, case
                    when ends_on > starts_on or start_time is null
                        then tsrange(starts_on, ends_on + 1)
                    when end_time > start_time
                        then tsrange(starts_on + start_time, starts_on + end_time)
                    when end_time < start_time  -- after midnight
                        then tsrange(starts_on + start_time, starts_on + 1 + end_time)
                    else tsrange(starts_on + start_time, starts_on + start_time + interval '2 hours')
                end as during
                from times
            )
            select member_id, other.name as event, other.starts_on, other.start_time
            from busy asked
            join busy other on other.during && asked.during
            join team.event_coverage on event_id = other.id
            where asked.id is null
            order by other.starts_on, other.start_time nulls first, member_id
            """,
            {
                "starts_on": starts_on,
                "ends_on": ends_on,
                "start_time": start_time,
                "end_time": end_time,
                "event_id": event_id,
            },
        ).fetchall()
