"""Everyone on the team sees the folders. The PMMC account plans them, and each person updates their own work."""
from typing import Annotated

from fastapi import APIRouter, Body

from app.models.folder import Camera, Folder, FolderForm, PartChange, Status
from app.services.folders import (
    add_folder, change_part, change_status, delete_folder, delete_part, find_cameras, find_folders, split_folder,
)
from app.services.people import CurrentPerson, PmmcAccount

router = APIRouter(tags=["Folders"])


@router.get("/cameras")
def cameras(person: CurrentPerson) -> list[Camera]:
    """The cameras a folder can be for."""
    return find_cameras()


@router.get("/events/{event_id}/folders")
def folders(person: CurrentPerson, event_id: int) -> list[Folder]:
    """The folders of an event, with who does each part and how far it is. Videos comes last."""
    return find_folders(event_id)


@router.post("/events/{event_id}/folders", status_code=204)
def add(person: PmmcAccount, event_id: int, folder: FolderForm) -> None:
    """Adds a folder with one part. Without a camera it is the Videos folder."""
    add_folder(event_id, folder)


@router.delete("/folders/{folder_id}", status_code=204)
def delete(person: PmmcAccount, folder_id: int) -> None:
    """Removes a folder and its parts."""
    delete_folder(folder_id)


@router.post("/folders/{folder_id}/parts", status_code=204)
def split(person: PmmcAccount, folder_id: int) -> None:
    """Adds an empty part, so someone else can do some of the photos. Not for Videos."""
    split_folder(folder_id)


@router.patch("/parts/{part_id}", status_code=204)
def change(person: PmmcAccount, part_id: int, part: PartChange) -> None:
    """Changes who does this part, its description, or both. Send only what changes."""
    change_part(part_id, part)


@router.put("/parts/{part_id}/status", status_code=204)
def set_status(person: CurrentPerson, part_id: int, status: Annotated[Status, Body()]) -> None:
    """How far the work is. It can also go back. Members can do this only for their own work."""
    change_status(person, part_id, status)


@router.delete("/parts/{part_id}", status_code=204)
def remove_part(person: PmmcAccount, part_id: int) -> None:
    """Removes one part of a split folder. The last one goes only with its folder."""
    delete_part(part_id)
