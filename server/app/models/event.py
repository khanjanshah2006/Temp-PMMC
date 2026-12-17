from datetime import date, time

from pydantic import BaseModel


class Event(BaseModel):
    id: int
    name: str
    venue: str
    is_fest: bool
    parent_event_id: int | None  # the fest it is part of
    starts_on: date
    ends_on: date
    start_time: time | None
    end_time: time | None
    covering: list[str]
