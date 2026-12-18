from fastapi import APIRouter

from app.models.member import Member, MemberForm, TeamMember
from app.services.members import add_member, bring_back, change_member, find_members, find_team, remove_member
from app.services.people import CurrentPerson, PmmcAccount

router = APIRouter(prefix="/members", tags=["Members"])


@router.get("")
def members(person: CurrentPerson) -> list[Member]:
    """The people who can be chosen to cover an event."""
    return find_members()


@router.get("/team")
def team(person: CurrentPerson) -> list[TeamMember]:
    """Everyone, past members too, with what each one still has to hand over."""
    return find_team()


@router.post("", status_code=204)
def post_member(person: PmmcAccount, member: MemberForm) -> None:
    """They can log in at once with this Google account."""
    add_member(member)


@router.put("/{member_id}", status_code=204)
def put_member(person: PmmcAccount, member_id: int, member: MemberForm) -> None:
    change_member(member_id, member)


@router.post("/{member_id}/remove", status_code=204)
def remove(person: PmmcAccount, member_id: int) -> None:
    """They can no longer log in. Refused while they have equipment, unfinished work or upcoming events."""
    remove_member(member_id)


@router.post("/{member_id}/back", status_code=204)
def back(person: PmmcAccount, member_id: int) -> None:
    """A past member returns to the team and can log in again."""
    bring_back(member_id)
