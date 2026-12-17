from fastapi import APIRouter

from app.models.work import EventWork
from app.services.people import CurrentPerson, PmmcAccount
from app.services.work import find_work, mark_mailed, mark_not_mailed

router = APIRouter(tags=["Work"])


@router.get("/work")
def work(person: CurrentPerson) -> list[EventWork]:
    """Every event with folders, newest first. The PMMC account gets everyone's work, a member only their own."""
    return find_work(person.member_id)


@router.put("/events/{event_id}/mailed", status_code=204)
def mailed(person: PmmcAccount, event_id: int) -> None:
    """The email about this event was sent. Only when everything is uploaded."""
    mark_mailed(event_id)


@router.delete("/events/{event_id}/mailed", status_code=204)
def not_mailed(person: PmmcAccount, event_id: int) -> None:
    """For an event marked by mistake."""
    mark_not_mailed(event_id)
