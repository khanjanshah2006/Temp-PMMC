from datetime import date, time

from pydantic import BaseModel, ConfigDict


class EventDetails(BaseModel):
    """What the add and edit form sends."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str
    venue: str
    is_fest: bool = False
    parent_event_id: int | None = None  # the fest it is part of
    starts_on: date
    ends_on: date
    start_time: time | None = None
    end_time: time | None = None  # earlier than start_time means after midnight


class Event(EventDetails):
    id: int
    covering: list[str]
