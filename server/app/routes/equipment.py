from typing import Annotated

from fastapi import APIRouter, Query

from app.models.equipment import Item, ItemForm, Move, NewItem
from app.services.equipment import add_item, edit_item, find_equipment, move_item, remove_item
from app.services.people import CurrentPerson, PmmcAccount

router = APIRouter(prefix="/equipment", tags=["Equipment"])


@router.get("")
def equipment(person: CurrentPerson) -> list[Item]:
    """Every item, with where it is. To show who has a bag's contents, follow inside_id to the bag."""
    return find_equipment()


@router.post("", status_code=204)
def post_item(person: PmmcAccount, item: NewItem) -> None:
    """Only the PMMC account adds equipment."""
    add_item(item)


@router.put("/{item_id}", status_code=204)
def put_item(person: PmmcAccount, item_id: int, item: ItemForm) -> None:
    """Only the PMMC account renames an item or fixes its type."""
    edit_item(item_id, item)


@router.post("/places/{place_id}/move", status_code=204)
def move(person: CurrentPerson, place_id: int, move: Move) -> None:
    """Anyone on the team moves items. Moving a bag or a drive moves what is inside it."""
    move_item(place_id, move)


@router.delete("/places/{place_id}", status_code=204)
def delete(person: PmmcAccount, place_id: int, quantity: Annotated[int, Query(ge=1)] = 1) -> None:
    """Takes some away, like a battery that died. Taking the last one deletes the item: it can be restored for 30 days.

    Refused for a bag or drive case with something inside, and for an SD card that still holds data.
    """
    remove_item(place_id, quantity)
