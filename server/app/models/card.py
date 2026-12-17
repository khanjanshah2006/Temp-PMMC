from datetime import date
from typing import Literal

from pydantic import BaseModel


class StoredEvent(BaseModel):
    id: int
    name: str
    starts_on: date
    ends_on: date


class CardOrDrive(BaseModel):
    id: int
    name: str
    type: Literal["SD card", "Drive"]
    events: list[StoredEvent]  # on a card: not transferred yet. On a drive: copied to it
