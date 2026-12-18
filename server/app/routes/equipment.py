from fastapi import APIRouter

from app.models.equipment import Item, Move, NewItem
from app.services.equipment import add_item, find_equipment, move_item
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


@router.post("/places/{place_id}/move", status_code=204)
def move(person: CurrentPerson, place_id: int, move: Move) -> None:
    """Anyone on the team moves items. Moving a bag or a drive moves what is inside it."""
    move_item(place_id, move)
