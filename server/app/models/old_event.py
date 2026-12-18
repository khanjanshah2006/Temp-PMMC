from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class OldEventForm(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str
    date: date
    drive_ids: list[int] = Field(min_length=1)  # more than one when there are copies
