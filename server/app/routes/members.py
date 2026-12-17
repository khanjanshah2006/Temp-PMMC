from fastapi import APIRouter

from app.models.member import Member
from app.services.members import find_members
from app.services.people import CurrentPerson

router = APIRouter(prefix="/members", tags=["Members"])


@router.get("")
def members(person: CurrentPerson) -> list[Member]:
    """The people who can be chosen to cover an event."""
    return find_members()
