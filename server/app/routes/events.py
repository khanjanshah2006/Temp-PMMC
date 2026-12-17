from datetime import date

from fastapi import APIRouter

from app.models.event import Event, EventDetails
from app.services.events import add_event, change_event, delete_event, find_event, find_events
from app.services.people import CurrentPerson, PmmcAccount

router = APIRouter(prefix="/events", tags=["Events"])


@router.get("")
def events(person: CurrentPerson, start: date, end: date | None = None) -> list[Event]:
    """Events and fests from start to end, in order. Without an end: everything from start on."""
    return find_events(start, end)


@router.get("/{event_id}")
def one_event(person: CurrentPerson, event_id: int) -> Event:
    return find_event(event_id)


@router.post("", status_code=201)
def add(person: PmmcAccount, event: EventDetails) -> Event:
    return add_event(event)


@router.put("/{event_id}")
def change(person: PmmcAccount, event_id: int, event: EventDetails) -> Event:
    """Replaces all the details. A fest moved to new dates takes its events along."""
    return change_event(event_id, event)


@router.delete("/{event_id}", status_code=204)
def delete(person: PmmcAccount, event_id: int) -> None:
    """Deletes an event. Deleting a fest deletes its events too."""
    delete_event(event_id)
