"""The Work page: what is left to do after each event, and which events are mailed."""
from fastapi import HTTPException
from psycopg.rows import class_row

from app.core import database
from app.models.work import EventWork
from app.services.events import lock_event, saving
from app.services.folders import FOLDER_ORDER, FOLDERS


def find_work(member_id: int | None) -> list[EventWork]:
    """The events with folders, newest first. With a member: only what that member does."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(EventWork)).execute(
            f"""
            select events.id, events.name, events.starts_on, events.ends_on, events.mailed_at,
                case when fest.id is not null
                    then json_build_object('name', fest.name, 'starts_on', fest.starts_on) end as fest,
                array_agg(to_json(folder) order by {FOLDER_ORDER}) as folders
            from ({FOLDERS}) as folder
            join team.events on events.id = event_id
            left join team.events fest on fest.id = events.parent_event_id
            group by events.id, fest.id
            order by events.starts_on desc, events.start_time desc nulls last, events.id desc
            """,
            {"member_id": member_id},
        ).fetchall()


def mark_mailed(event_id: int) -> None:
    """Work added later does not change this: the email was sent."""
    with saving() as connection:
        lock_event(connection, event_id)
        ready, = connection.execute(
            """
            select coalesce(bool_and(status = 'uploaded'), false)  -- false without any folder
            from team.parts join team.folders on folders.id = folder_id
            where event_id = %s and folders.deleted_at is null and parts.deleted_at is null
            """,
            [event_id],
        ).fetchone()
        if not ready:
            raise HTTPException(422, "Everything has to be uploaded before the event is marked as mailed")
        connection.execute("update team.events set mailed_at = coalesce(mailed_at, now()) where id = %s", [event_id])


def mark_not_mailed(event_id: int) -> None:
    with saving() as connection:
        lock_event(connection, event_id)
        connection.execute("update team.events set mailed_at = null where id = %s", [event_id])
