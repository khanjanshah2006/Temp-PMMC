"""To delete an old event, use DELETE /events/{event_id}."""
from fastapi import APIRouter

from app.models.old_event import OldEventForm
from app.services.old_events import add_old_event
from app.services.people import PmmcAccount

router = APIRouter(tags=["Old events"])


@router.post("/old-events", status_code=204)
def add(person: PmmcAccount, event: OldEventForm) -> None:
    """An event from before this site, so its data can be found. It stays out of the calendar and the Work page."""
    add_old_event(event)
