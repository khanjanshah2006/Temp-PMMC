"""The server. Every address here starts with /api."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException

from app import database


@asynccontextmanager
async def lifespan(app: FastAPI):
    if database.pool:
        database.pool.open()
    yield
    if database.pool:
        database.pool.close()


app = FastAPI(
    title="PMMC team site",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)


@app.get("/api/health")
def health():
    """Says whether the server is running."""
    return {"ok": True}


@app.get("/api/health/database")
def database_health():
    """Says whether the server can use the database."""
    if database.pool is None:
        raise HTTPException(503, "The address or password is missing in server/.env")
    if not database.is_connected():
        raise HTTPException(503, "The database cannot be reached")
    return {"ok": True}
