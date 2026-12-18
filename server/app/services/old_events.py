"""Events from before this site: only a name, a date and the drives that hold them."""
from app.models.old_event import OldEventForm
from app.services.events import saving


def add_old_event(event: OldEventForm) -> None:
    with saving() as connection:
        connection.execute(
            """
            with event as (
                insert into team.events (name, is_old, starts_on, ends_on) values (%(name)s, true, %(date)s, %(date)s)
                returning id
            )
            insert into team.event_drives (event_id, drive_id)
            select distinct id, unnest(%(drive_ids)s::bigint[]) from event
            """,
            event.model_dump(),
        )
