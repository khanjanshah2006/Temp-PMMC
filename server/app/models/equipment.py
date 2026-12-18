from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.member import Member

Type = Literal[
    "Camera", "Lens", "Battery", "Charger", "SD card", "Drive", "Bag", "Flash",
    "Light", "Mic", "Filter", "Adapter", "Tripod", "Gimbal", "Other",
]


class Place(BaseModel):
    id: int
    quantity: int  # always 1 for a camera, SD card, drive or bag
    member: Member | None  # who has it
    inside_id: int | None  # the bag, or the drive whose case holds it. Both empty: In storage


class Item(BaseModel):
    id: int
    name: str
    type: Type
    places: list[Place]  # identical items, like batteries, can be in several places


class Move(BaseModel):
    """Where it goes: a person, a bag or a drive's case, or neither for In storage."""

    member_id: int | None = None
    inside_id: int | None = None
    quantity: int = Field(1, ge=1)


class ItemForm(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str
    type: Type


class NewItem(Move, ItemForm):
    """A name already used by identical items of the same type adds to them."""
