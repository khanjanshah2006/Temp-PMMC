"""Anyone on the team can use all of these."""
from fastapi import APIRouter

from app.models.card import CardOrDrive
from app.services.cards import add_card, add_drive, find_cards_and_drives, remove_card, remove_drive, transfer_card
from app.services.people import CurrentPerson

router = APIRouter(tags=["Cards and drives"])


@router.get("/cards-and-drives")
def cards_and_drives(person: CurrentPerson) -> list[CardOrDrive]:
    """Every SD card and drive, with the events on it. A card without events is free to use."""
    return find_cards_and_drives()


@router.put("/events/{event_id}/cards/{card_id}", status_code=204)
def put_card(person: CurrentPerson, event_id: int, card_id: int) -> None:
    """This card holds photos or videos of the event."""
    add_card(event_id, card_id)


@router.delete("/events/{event_id}/cards/{card_id}", status_code=204)
def delete_card(person: CurrentPerson, event_id: int, card_id: int) -> None:
    """For a card chosen by mistake. After copying its data, use transfer."""
    remove_card(event_id, card_id)


@router.post("/events/{event_id}/cards/{card_id}/transfer")
def transfer(person: CurrentPerson, event_id: int, card_id: int, drive_ids: list[int]) -> list[int]:
    """The card's data is now on these drives. They are added to the event, and the card is free of it.

    Returns the drives that are new for the event. To undo: add the card again, and remove only those drives.
    """
    return transfer_card(event_id, card_id, drive_ids)


@router.put("/events/{event_id}/drives/{drive_id}", status_code=204)
def put_drive(person: CurrentPerson, event_id: int, drive_id: int) -> None:
    """This drive has a copy of the event."""
    add_drive(event_id, drive_id)


@router.delete("/events/{event_id}/drives/{drive_id}", status_code=204)
def delete_drive(person: CurrentPerson, event_id: int, drive_id: int) -> None:
    """This drive has no copy of the event, or not any more."""
    remove_drive(event_id, drive_id)
