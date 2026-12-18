"""Dividing the work after an event: the folders, their parts, and who does each part."""
from fastapi import HTTPException
from psycopg import Connection
from psycopg.rows import class_row

from app.core import database
from app.models.folder import Camera, Folder, FolderForm, PartChange, Status
from app.models.person import Person
from app.services.events import lock_event, saving

# The folders with their parts. With a member_id: only that member's parts, and the folders they are in.
FOLDERS = """
    select folders.id, event_id, equipment.name as camera, label, parts
    from team.folders
    join team.events on events.id = event_id and events.deleted_at is null
    left join team.equipment on equipment.id = camera_id
    cross join lateral (
        select array_agg(
            json_build_object(
                'id', part.id, 'number', number, 'description', description, 'status', status, 'assignee',
                case when members.id is not null then json_build_object('id', members.id, 'name', members.name) end
            ) order by part.id
        ) as parts
        from (
            select *, case when count(*) over () > 1 then row_number() over (order by id) end as number
            from team.parts where folder_id = folders.id and deleted_at is null
        ) as part
        left join team.members on members.id = assignee_id
        where %(member_id)s::bigint is null or assignee_id = %(member_id)s
    ) as own
    where folders.deleted_at is null and parts is not null
"""
FOLDER_ORDER = "lower(camera) nulls last, lower(label)"  # Videos last


def find_cameras() -> list[Camera]:
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Camera)).execute(
            "select id, name from team.equipment where type = 'Camera' and deleted_at is null order by lower(name)"
        ).fetchall()


def find_folders(event_id: int) -> list[Folder]:
    """The folders of an event, with Videos last."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Folder)).execute(
            f"select * from ({FOLDERS}) as folder where event_id = %(event_id)s order by {FOLDER_ORDER}",
            {"event_id": event_id, "member_id": None},
        ).fetchall()


def add_folder(event_id: int, folder: FolderForm) -> None:
    with saving() as connection:
        lock_event(connection, event_id)
        check_active(connection, folder.assignee_id)
        connection.execute(
            """
            with folder as (
                insert into team.folders (event_id, camera_id, label) values (%s, %s, %s) returning id
            )
            insert into team.parts (folder_id, assignee_id) select id, %s from folder
            """,
            [event_id, folder.camera_id, folder.label, folder.assignee_id],
        )


def delete_folder(folder_id: int) -> None:
    """Hides the folder and its parts. Nothing is erased."""
    with saving() as connection:
        lock_folder(connection, folder_id)
        connection.execute("update team.folders set deleted_at = now() where id = %s", [folder_id])


def split_folder(folder_id: int) -> None:
    with saving() as connection:
        if lock_folder(connection, folder_id) is None:
            raise HTTPException(422, "One person sorts all the videos, so this folder cannot be split")
        connection.execute("insert into team.parts (folder_id) values (%s)", [folder_id])


def change_part(part_id: int, part: PartChange) -> None:
    with saving() as connection:
        _, assignee_id = lock_part(connection, part_id)
        if "assignee_id" in part.model_fields_set and part.assignee_id != assignee_id:
            assignee_id = part.assignee_id
            check_active(connection, assignee_id)
        connection.execute(
            "update team.parts set description = coalesce(%s, description), assignee_id = %s where id = %s",
            [part.description, assignee_id, part_id],
        )


def change_status(person: Person, part_id: int, status: Status) -> None:
    with saving() as connection:
        _, assignee_id = lock_part(connection, part_id)
        if person.kind != "pmmc" and person.member_id != assignee_id:
            raise HTTPException(403, "Only the person doing this work, or the PMMC account, can change its status")
        connection.execute("update team.parts set status = %s where id = %s", [status, part_id])


def delete_part(part_id: int) -> None:
    with saving() as connection:
        folder_id, _ = lock_part(connection, part_id)
        deleted = connection.execute(
            """
            update team.parts set deleted_at = now() where id = %(part)s and exists (
                select from team.parts where folder_id = %(folder)s and id <> %(part)s and deleted_at is null
            )
            """,
            {"part": part_id, "folder": folder_id},
        ).rowcount
        if not deleted:
            raise HTTPException(422, "This is the folder's only part. Remove the folder instead")


def lock_folder(connection: Connection, folder_id: int) -> int | None:
    """Returns the camera's id. Nobody else can change the folder until this is saved."""
    found = connection.execute(
        """
        select camera_id from team.folders join team.events on events.id = event_id
        where folders.id = %s and folders.deleted_at is null and events.deleted_at is null
        for update of folders
        """,
        [folder_id],
    ).fetchone()
    if not found:
        raise HTTPException(404, "This folder does not exist, or was removed")
    return found[0]


def lock_part(connection: Connection, part_id: int) -> tuple[int, int | None]:
    """Returns the ids of its folder and assignee. Nobody else can change either until this is saved."""
    found = connection.execute(
        """
        select folder_id, assignee_id from team.parts
        join team.folders on folders.id = folder_id
        join team.events on events.id = event_id
        where parts.id = %s and parts.deleted_at is null and folders.deleted_at is null and events.deleted_at is null
        for update of folders, parts
        """,
        [part_id],
    ).fetchone()
    if not found:
        raise HTTPException(404, "This part does not exist, or was removed")
    return found


def check_active(connection: Connection, member_id: int | None) -> None:
    """New work goes only to people still on the team. None is fine: nobody yet."""
    if member_id is not None and not connection.execute(
        "select 1 from team.members where id = %s and left_at is null for share", [member_id]  # see remove_member
    ).fetchone():
        raise HTTPException(422, "The person you chose is no longer on the team")
