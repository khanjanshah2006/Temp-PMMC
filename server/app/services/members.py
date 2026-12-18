from fastapi import HTTPException
from psycopg.rows import class_row

from app.core import config, database
from app.models.member import Member, MemberForm, TeamMember
from app.services.events import saving

# Convenor first, then Dy. Convenor, then by student ID (the part of the email before @).
ORDER = "array_position(array['Convenor', 'Dy. Convenor'], role), split_part(email, '@', 1), id"

TEAM = """
    select id, name, role, email, left_at,
        array(
            select equipment.name from team.equipment_places join team.equipment on equipment.id = equipment_id
            where member_id = members.id order by lower(equipment.name)
        ) as has,
        (
            select count(*) from team.parts
            join team.folders on folders.id = folder_id
            join team.events on events.id = event_id
            where assignee_id = members.id and status <> 'uploaded'
                and parts.deleted_at is null and folders.deleted_at is null and events.deleted_at is null
        ) as work,
        (
            select count(*) from team.event_coverage join team.events on events.id = event_id
            where member_id = members.id and events.deleted_at is null
                and ends_on >= (now() at time zone 'Asia/Kolkata')::date
        ) as covering
    from team.members
"""


def find_members() -> list[Member]:
    """The active members. Past members stay on their events but cannot be chosen for new ones."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Member)).execute(
            f"select id, name from team.members where left_at is null order by {ORDER}"
        ).fetchall()


def find_team() -> list[TeamMember]:
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(TeamMember)).execute(TEAM + f" order by {ORDER}").fetchall()


def add_member(member: MemberForm) -> None:
    check_not_pmmc(member)
    with saving() as connection:
        connection.execute(
            "insert into team.members (name, role, email) values (%(name)s, %(role)s, lower(%(email)s))",
            member.model_dump(),
        )


def change_member(member_id: int, member: MemberForm) -> None:
    """A new email works at once: the old account can no longer log in."""
    check_not_pmmc(member)
    with saving() as connection:
        found = connection.execute(
            "update team.members set name = %(name)s, role = %(role)s, email = lower(%(email)s)"
            " where id = %(id)s returning id",
            member.model_dump() | {"id": member_id},
        ).fetchone()
        if not found:
            raise not_found()


def remove_member(member_id: int) -> None:
    """Refused until everything is handed over. Finished work and past coverage stay under their name."""
    with saving() as connection:
        # Locked first, so nothing new can be given to them meanwhile (see check_active). Counted after,
        # in a second query: a query sees only what was saved before it started, even if it waits for the lock.
        if not connection.execute("select 1 from team.members where id = %s for update", [member_id]).fetchone():
            raise not_found()
        member = connection.cursor(row_factory=class_row(TeamMember)).execute(TEAM + " where id = %s", [member_id]).fetchone()
        if member.has or member.work or member.covering:
            raise HTTPException(422, f"{member.name} still has equipment, work or upcoming events. Hand them over first")
        connection.execute("update team.members set left_at = coalesce(left_at, now()) where id = %s", [member_id])


def bring_back(member_id: int) -> None:
    with saving() as connection:
        if not connection.execute(
            "update team.members set left_at = null where id = %s returning id", [member_id]
        ).fetchone():
            raise not_found()


def check_not_pmmc(member: MemberForm) -> None:
    if member.email.lower() == config.PMMC_EMAIL:
        raise HTTPException(422, "This is the PMMC account. It can always log in, so don't add it")


def not_found() -> HTTPException:
    return HTTPException(404, "Can't find this member")
