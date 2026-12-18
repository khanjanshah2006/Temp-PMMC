from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

Role = Literal["Convenor", "Dy. Convenor", "Core member"]


class Member(BaseModel):
    id: int
    name: str


class TeamMember(Member):
    """A member, past ones too, with what they would have to hand over before leaving."""

    role: Role  # shown only, gives no extra rights
    email: str
    left_at: datetime | None  # empty means on the team
    has: list[str]  # equipment with them directly. A bag counts once, with everything inside it
    work: int  # parts not uploaded yet
    covering: int  # events from today on


class MemberForm(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str
    role: Role = "Core member"
    email: str  # the Google account they log in with
