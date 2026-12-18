"""Where each item is. The database checks the rules on bags and drive cases (see migration 008)."""
from fastapi import HTTPException
from psycopg import Connection
from psycopg.rows import class_row

from app.core import database
from app.models.equipment import Item, Move, NewItem
from app.services.events import saving
from app.services.folders import check_active

ONE_OF_A_KIND = ("Camera", "SD card", "Drive", "Bag")  # each has its own name. Other types are counted


def find_equipment() -> list[Item]:
    """Every item and where it is. A bag's contents point to the bag, so moving the bag moves them too."""
    with database.pool.connection() as connection:
        return connection.cursor(row_factory=class_row(Item)).execute(
            """
            select id, name, type, array(
                select json_build_object(
                    'id', places.id, 'quantity', quantity, 'inside_id', inside_id,
                    'member', case when members.id is not null then json_build_object('id', members.id, 'name', members.name) end
                )
                from team.equipment_places places
                left join team.members on members.id = member_id
                where equipment_id = equipment.id
                order by places.id
            ) as places
            from team.equipment
            order by lower(name)
            """
        ).fetchall()


def add_item(item: NewItem) -> None:
    with saving() as connection:
        check_active(connection, item.member_id)
        # The update only finds identical items of the same type: then the new ones are added to them.
        row = connection.execute(
            """
            insert into team.equipment (name, type) values (%(name)s, %(type)s)
            on conflict (lower(name)) do update set name = equipment.name
                where equipment.type = excluded.type and excluded.type <> all(%(one_of_a_kind)s)
            returning id
            """,
            item.model_dump() | {"one_of_a_kind": list(ONE_OF_A_KIND)},
        ).fetchone()
        if not row:
            raise HTTPException(422, f"{item.name} is already on the list")
        put(connection, row[0], item)


def move_item(place_id: int, move: Move) -> None:
    """Takes some or all of what is in one place and puts it in another. The total never changes."""
    with saving() as connection:
        check_active(connection, move.member_id)
        found = connection.execute(
            "select equipment_id, quantity from team.equipment_places where id = %s for update", [place_id]
        ).fetchone()
        if not found:
            raise HTTPException(409, "Someone has just moved it. Look where it is now")
        equipment_id, there = found
        if move.quantity > there:
            raise HTTPException(422, f"Only {there} {'is' if there == 1 else 'are'} there")
        if move.quantity == there:
            connection.execute("delete from team.equipment_places where id = %s", [place_id])
        else:
            connection.execute(
                "update team.equipment_places set quantity = quantity - %s where id = %s", [move.quantity, place_id]
            )
        put(connection, equipment_id, move)


def put(connection: Connection, equipment_id: int, spot: Move) -> None:
    connection.execute(
        """
        insert into team.equipment_places (equipment_id, type, quantity, member_id, inside_id, inside_type)
        select id, type, %(quantity)s, %(member_id)s, %(inside_id)s,
            (select type from team.equipment where id = %(inside_id)s)
        from team.equipment where id = %(equipment_id)s
        on conflict (equipment_id, member_id, inside_id) do update
            set quantity = equipment_places.quantity + excluded.quantity
        """,
        spot.model_dump() | {"equipment_id": equipment_id},
    )
