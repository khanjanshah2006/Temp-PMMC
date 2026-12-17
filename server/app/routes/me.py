from fastapi import APIRouter

from app.models.person import Person
from app.services.people import CurrentPerson

router = APIRouter(prefix="/me", tags=["Login"])


@router.get("")
def me(person: CurrentPerson) -> Person:
    """The person who is logged in. 401 means log in first, 403 means not on the team list."""
    return person
