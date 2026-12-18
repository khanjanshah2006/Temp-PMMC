from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict

from app.models.member import Member


class EventDetails(BaseModel):
    """What the form sends and the site shows."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str
    venue: str
    is_fest: bool = False
    parent_event_id: int | None = None  # the fest it is part of
    starts_on: date
    ends_on: date
    start_time: time | None = None
    end_time: time | None = None  # on a one-day event, earlier than start_time means after midnight


class EventForm(EventDetails):
    covering: list[int] | None = None  # member ids. Left out: nobody changes


class Event(EventDetails):
    id: int
    covering: list[Member]
    mailed_at: datetime | None


class Fest(BaseModel):
    """The fest an event is part of: enough to name its day."""

    name: str
    starts_on: date


class Clash(BaseModel):
    """Another event a member is covering at the same time."""

    event_id: int | None  # the event asked about, if it is saved
    member_id: int
    event: str  # the other one
    starts_on: date
    start_time: time | None
