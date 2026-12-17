from fastapi import APIRouter

from app.core import database

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def server_health():
    """Says whether the server is running."""
    return {"ok": True}


@router.get("/database")
def database_health():
    """Says whether the server can use the database. 503 means it cannot."""
    with database.pool.connection() as connection:
        connection.execute("select 1")
    return {"ok": True}
