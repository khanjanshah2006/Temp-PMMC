from contextlib import contextmanager
from datetime import date

from fastapi import HTTPException
from psycopg import Connection
from psycopg.errors import IntegrityError
from psycopg.rows import class_row

from app.core import database
from app.models.event import Event, EventForm
from app.services.coverage import set_covering

EVENTS = """
    select id, name, venue, is_fest, parent_event_id, starts_on, ends_on, start_time, end_time, mailed_at,
        array(
            select json_build_object('id', members.id, 'name', members.name)
            from team.event_coverage join team.members on members.id = member_id
            where event_id = events.id order by members.name
        ) as covering
    from team.events
    where deleted_at is null and not is_old
"""

NOT_IN_FEST = "This is not a day of the fest. The fest may have been changed or deleted"

# The database checks these rules (see migrations). Here is what to tell the person.
PROBLEMS = {
    "events_name_check": "Add a name",
    "events_venue_check": "Add a venue",
    "dates_in_order": "The last day is before the first day",
    "one_day_event_has_a_start_time": "Add a start time",
    "end_time_needs_a_start_time": "Add a start time",
    "no_fest_inside_a_fest": "A fest cannot be part of another fest",
    "events_parent_event_id_fkey": NOT_IN_FEST,
    "event_within_its_fest": NOT_IN_FEST,
    "fest_includes_its_events": "Some of its events are outside these dates",
    "must_be_an_sd_card": "This SD card does not exist",
    "must_be_a_drive": "This drive does not exist",
    "must_be_a_camera": "This camera does not exist",
    "videos_have_no_label": "The Videos folder has no label",
    "same_folder_twice": "This folder is already added. Only folders of a camera can be added twice, with different labels",
    "started_work_has_someone": "Choose who does this work first. Work that has started needs a person",
    "equipment_name_check": "Add a name",
    "named_item_is_one": "Add one at a time: each camera, SD card, drive and bag has its own name",
    "holder_has_a_type": "This bag or drive does not exist",
    "with_a_person_or_inside": "Choose a person or a bag, not both",
    "only_bags_and_drives_hold": "Only a bag or a drive's case can hold other items",
    "no_bag_in_a_bag": "A bag cannot go inside another bag",
    "drive_case_holds_sd_cards": "A drive's case holds only SD cards",
    "members_name_check": "Add a name",
    "name_used_twice": "Another item has this name now. Give this one a new name",
    "members_email_check": "Check the Google account. It looks like name@gmail.com",
    "members_email_key": "This Google account is already on the team list. Someone who left can be brought back",
}


def find_events(start: date, end: date | None) -> list[Event]:
    """Events with at least one day from start to end, and the fests they are in."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Event)).execute(
            EVENTS + "and ends_on >= %s and starts_on <= coalesce(%s, 'infinity'::date)"
            " order by starts_on, start_time nulls first, id",
            [start, end],
        ).fetchall()


def find_event(event_id: int) -> Event:
    with database.pool.connection() as connection:
        event = connection.cursor(row_factory=class_row(Event)).execute(EVENTS + "and id = %s", [event_id]).fetchone()
    if not event:
        raise not_found()
    return event


def add_event(event: EventForm) -> Event:
    with saving() as connection:
        row = connection.execute(
            """
            insert into team.events
                (name, venue, is_fest, parent_event_id, starts_on, ends_on, start_time, end_time)
            values (%(name)s, %(venue)s, %(is_fest)s, %(parent_event_id)s,
                %(starts_on)s, %(ends_on)s, %(start_time)s, %(end_time)s)
            returning id
            """,
            event.model_dump(),
        ).fetchone()
        if row is None:
            raise RuntimeError("Creating the event did not return an id")
        event_id, = row
        set_covering(connection, event_id, event.covering or [])
    return find_event(event_id)


def change_event(event_id: int, event: EventForm) -> Event:
    """Saves the whole form. A fest moved to new dates takes its events along."""
    with saving() as connection:
        before = connection.execute(
            "select starts_on, ends_on from team.events where id = %s and deleted_at is null and not is_old for update", [event_id]
        ).fetchone()
        if not before:
            raise not_found()
        connection.execute(
            """
            update team.events set name = %(name)s, venue = %(venue)s, is_fest = %(is_fest)s,
                parent_event_id = %(parent_event_id)s, starts_on = %(starts_on)s, ends_on = %(ends_on)s,
                start_time = %(start_time)s, end_time = %(end_time)s
            where id = %(id)s
            """,
            event.model_dump() | {"id": event_id},
        )
        days = (event.starts_on - before[0]).days
        # Both dates moved equally: the fest moved. Otherwise it only got longer or shorter, and its events stay.
        if days == (event.ends_on - before[1]).days != 0:
            connection.execute(
                "update team.events set starts_on = starts_on + %(days)s::int, ends_on = ends_on + %(days)s::int"
                " where parent_event_id = %(id)s",
                {"days": days, "id": event_id},
            )
        if event.covering is not None:
            set_covering(connection, event_id, event.covering)
    return find_event(event_id)


def change_covering(event_id: int, member_ids: list[int]) -> Event:
    with saving() as connection:
        lock_event(connection, event_id)
        set_covering(connection, event_id, member_ids)
    return find_event(event_id)


def delete_event(event_id: int) -> None:
    """Hides an event, and the events inside it if it is a fest. Nothing is erased."""
    with saving() as connection:
        deleted = connection.execute(
            "update team.events set deleted_at = now() where %s in (id, parent_event_id) and deleted_at is null",
            [event_id],
        ).rowcount
    if not deleted:
        raise not_found()


def lock_event(connection: Connection, event_id: int) -> None:
    """Nobody else can change or delete the event until this is saved. An old event cannot be changed."""
    found = connection.execute(
        "select from team.events where id = %s and deleted_at is null and not is_old for update", [event_id]
    )
    if found.fetchone() is None:
        raise not_found()


@contextmanager
def saving():
    """Saves all the changes inside it or none, and explains a refusal by the database."""
    try:
        with database.pool.connection() as connection:
            yield connection
    except IntegrityError as problem:
        raise HTTPException(422, PROBLEMS[problem.diag.constraint_name])


def not_found() -> HTTPException:
    return HTTPException(404, "This event does not exist, or was deleted")
