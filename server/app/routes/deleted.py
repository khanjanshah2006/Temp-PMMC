from typing import Annotated

from fastapi import APIRouter, Body

from app.models.deleted import Deleted, Kind
from app.services.deleted import find_deleted, restore
from app.services.people import CurrentPerson, PmmcAccount

router = APIRouter(prefix="/deleted", tags=["Deleted items"])


@router.get("")
def deleted(person: CurrentPerson) -> list[Deleted]:
    """What was deleted in the last 30 days. Anything older is erased for good when this is asked."""
    return find_deleted()


@router.post("/{kind}/{item_id}/restore", status_code=204)
def post_restore(
    person: PmmcAccount, kind: Kind, item_id: int, name: Annotated[str | None, Body(embed=True)] = None
) -> None:
    """Brings it back as it was. Equipment comes back In storage.

    422 when it no longer fits, such as an event outside its fest's new dates, or a name now used by another item:
    then send a new name.
    """
    restore(kind, item_id, name.strip() if name else None)
