"""Starts the server and connects the routes. Every address starts with /api."""
from contextlib import asynccontextmanager

import psycopg
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from app.core import database
from app.routes import backup, cards, deleted, equipment, events, folders, health, me, members, old_events, work


@asynccontextmanager
async def lifespan(app):
    with database.pool:
        yield


app = FastAPI(title="PMMC team site", docs_url="/api/docs", openapi_url="/api/openapi.json", lifespan=lifespan)
for feature in (health, me, events, members, cards, folders, work, old_events, equipment, deleted, backup):
    app.include_router(feature.router, prefix="/api")


@app.exception_handler(psycopg.OperationalError)
def database_problem(request, problem):
    return JSONResponse({"detail": "The database cannot be reached"}, 503)
