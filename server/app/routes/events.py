from datetime import date, time

from fastapi import APIRouter

from app.models.event import Clash, Event, EventForm
from app.services.coverage import find_busy, find_clashes
from app.services.events import add_event, change_covering, change_event, delete_event, find_event, find_events
from app.services.people import CurrentPerson, PmmcAccount

router = APIRouter(prefix="/events", tags=["Events"])


@router.get("")
def events(person: CurrentPerson, start: date, end: date | None = None) -> list[Event]:
    """Events and fests from start to end, in order. Without an end: everything from start on."""
    return find_events(start, end)


@router.get("/busy")  # above "/{event_id}", which would take "busy" for an id
def busy(
    person: CurrentPerson,
    starts_on: date,
    ends_on: date,
    start_time: time | None = None,
    end_time: time | None = None,
    event_id: int | None = None,
) -> list[Clash]:
    """Who is busy at this time, and with what. Only a warning. event_id leaves out the event itself."""
    return find_busy(starts_on, ends_on, start_time, end_time, event_id)


@router.get("/{event_id}")
def one_event(person: CurrentPerson, event_id: int) -> Event:
    return find_event(event_id)


@router.get("/{event_id}/clashes")
def clashes(person: CurrentPerson, event_id: int) -> list[Clash]:
    """People on this event who are also on another one at the same time. For a fest: on any of its events."""
    return find_clashes(event_id)


@router.post("", status_code=201)
def add(person: PmmcAccount, event: EventForm) -> Event:
    return add_event(event)


@router.put("/{event_id}")
def change(person: PmmcAccount, event_id: int, event: EventForm) -> Event:
    """Replaces all the details. A fest moved to new dates takes its events along."""
    return change_event(event_id, event)


@router.put("/{event_id}/covering")
def covering(person: PmmcAccount, event_id: int, member_ids: list[int]) -> Event:
    """Sets who is covering the event. Send everyone's id, not only the new ones."""
    return change_covering(event_id, member_ids)


@router.delete("/{event_id}", status_code=204)
def delete(person: PmmcAccount, event_id: int) -> None:
    """Deletes an event. Deleting a fest deletes its events too."""
    delete_event(event_id)
