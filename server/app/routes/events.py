from datetime import date

from fastapi import APIRouter

from app.models.event import Event
from app.services.events import find_events
from app.services.people import CurrentPerson

router = APIRouter(prefix="/events", tags=["Events"])


@router.get("")
def events(person: CurrentPerson, start: date, end: date | None = None) -> list[Event]:
    """Events and fests from start to end, in order. Without an end: everything from start on."""
    return find_events(start, end)
