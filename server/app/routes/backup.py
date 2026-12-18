from fastapi import APIRouter, Response

from app.services.backup import file_name, make_backup
from app.services.people import PmmcAccount

router = APIRouter(prefix="/backup", tags=["Backup"])


@router.get("", response_class=Response)
def backup(person: PmmcAccount) -> Response:
    """An Excel file with every record. Photos and videos are never stored here, so they are not in it."""
    return Response(
        make_backup(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{file_name()}"'},
    )
