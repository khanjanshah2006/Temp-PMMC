from datetime import datetime
from typing import Literal

from pydantic import BaseModel

Kind = Literal["event", "folder", "part", "equipment"]


class Deleted(BaseModel):
    kind: Kind
    id: int
    name: str  # a folder or part is named by its camera, label and description, such as "Canon R10, stage"
    what: str  # Event, Fest, Old event, Folder, Part, or the type of equipment
    event: str | None  # where a folder or part was
    deleted_at: datetime  # it can be restored for 30 days after this
