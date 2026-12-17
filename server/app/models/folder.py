from typing import Literal

from pydantic import BaseModel, ConfigDict

from app.models.member import Member

# Photos: not started, editing, uploaded. Videos: not sorted, sorted, uploaded.
Status = Literal["pending", "in_progress", "uploaded"]


class Camera(BaseModel):
    id: int
    name: str


class FolderForm(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    camera_id: int | None  # None is the Videos folder
    label: str = ""  # tells two folders of the same camera apart
    assignee_id: int | None = None


class PartChange(BaseModel):
    """Only what changes. The rest is left out, so it cannot undo what someone else just saved."""

    model_config = ConfigDict(str_strip_whitespace=True)

    description: str | None = None  # such as "photos 1 to 400"
    assignee_id: int | None = None  # None, when sent, means nobody


class Part(BaseModel):
    id: int
    number: int | None  # 1, 2 and so on when the folder is split
    description: str
    assignee: Member | None
    status: Status


class Folder(BaseModel):
    id: int
    camera: str | None  # None is the Videos folder
    label: str
    parts: list[Part]  # more than one when the folder is split
