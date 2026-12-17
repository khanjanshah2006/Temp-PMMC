from typing import Literal

from pydantic import BaseModel


class Person(BaseModel):
    """Whoever is logged in: the shared PMMC account or one member."""

    kind: Literal["pmmc", "member"]
    member_id: int | None = None
    name: str
    role: str | None = None
    email: str
