"""Which SD cards still hold an event, and which drives it is on."""
from fastapi import HTTPException
from psycopg import Connection
from psycopg.rows import class_row

from app.core import database
from app.models.card import CardOrDrive
from app.services.events import lock_event, saving


def find_cards_and_drives() -> list[CardOrDrive]:
    """Every card and drive, with the events on it, also old ones. The oldest event comes first."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(CardOrDrive)).execute(
            """
            with stored as (
                select event_id, sd_card_id as equipment_id from team.event_cards
                union all
                select event_id, drive_id from team.event_drives
            )
            select id, name, type, array(
                select json_build_object(
                    'id', events.id, 'name', events.name, 'starts_on', events.starts_on, 'ends_on', events.ends_on,
                    'is_old', events.is_old,
                    'fest', case when fest.id is not null then json_build_object('name', fest.name, 'starts_on', fest.starts_on) end
                )
                from stored
                join team.events on events.id = event_id
                left join team.events fest on fest.id = events.parent_event_id
                where equipment_id = equipment.id and events.deleted_at is null
                order by events.starts_on, events.id
            ) as events
            from team.equipment
            where type in ('SD card', 'Drive') and deleted_at is null
            order by lower(name)
            """
        ).fetchall()


def add_card(event_id: int, card_id: int) -> None:
    """A card can hold several events, so one that is already in use is allowed."""
    with saving() as connection:
        lock_event(connection, event_id)
        connection.execute(
            "insert into team.event_cards (event_id, sd_card_id) values (%s, %s) on conflict do nothing",
            [event_id, card_id],
        )


def remove_card(event_id: int, card_id: int) -> None:
    with saving() as connection:
        connection.execute("delete from team.event_cards where event_id = %s and sd_card_id = %s", [event_id, card_id])


def transfer_card(event_id: int, card_id: int, drive_ids: list[int]) -> list[int]:
    """Adds the drives and frees the card, both or neither. Returns the drives the event was not on before."""
    if not drive_ids:
        raise HTTPException(422, "Choose the drive it is on now")
    with saving() as connection:
        lock_event(connection, event_id)
        freed = connection.execute(
            "delete from team.event_cards where event_id = %s and sd_card_id = %s", [event_id, card_id]
        ).rowcount
        if not freed:
            raise HTTPException(409, "This card no longer holds the event. Someone may have transferred it already")
        return add_drives(connection, event_id, drive_ids)


def add_drive(event_id: int, drive_id: int) -> None:
    with saving() as connection:
        lock_event(connection, event_id)
        add_drives(connection, event_id, [drive_id])


def remove_drive(event_id: int, drive_id: int) -> None:
    with saving() as connection:
        connection.execute("delete from team.event_drives where event_id = %s and drive_id = %s", [event_id, drive_id])


def add_drives(connection: Connection, event_id: int, drive_ids: list[int]) -> list[int]:
    added = connection.execute(
        "insert into team.event_drives (event_id, drive_id) select %s, unnest(%s::bigint[])"
        " on conflict do nothing returning drive_id",
        [event_id, drive_ids],
    )
    return [drive_id for (drive_id,) in added]
