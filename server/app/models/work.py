from datetime import date, datetime

from pydantic import BaseModel

from app.models.folder import Folder


class Fest(BaseModel):
    name: str
    starts_on: date


class EventWork(BaseModel):
    """An event with its folders. For a member: only their own parts."""

    id: int
    name: str
    starts_on: date
    ends_on: date
    fest: Fest | None  # the fest it is part of
    mailed_at: datetime | None
    folders: list[Folder]
