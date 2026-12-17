"""Decides who may come in. Every endpoint with team data asks for CurrentPerson or PmmcAccount."""
from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from psycopg.rows import class_row

from app.core import config, database, security
from app.models.person import Person


def current_person(login: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())]) -> Person:
    email = security.google_email(login.credentials)
    if email == config.PMMC_EMAIL:
        return Person(kind="pmmc", name="PMMC", email=email)

    # Read on every request, so removing someone works at once.
    with database.pool.connection() as connection:
        member = connection.cursor(row_factory=class_row(Person)).execute(
            "select 'member' as kind, id as member_id, name, role, email"
            " from team.members where email = %s and left_at is null",
            [email],
        ).fetchone()
    if not member:
        raise HTTPException(403, "This account is not on the team list")
    return member


CurrentPerson = Annotated[Person, Depends(current_person)]


def pmmc_account(person: CurrentPerson) -> Person:
    if person.kind != "pmmc":
        raise HTTPException(403, "Only the PMMC account can do this")
    return person


PmmcAccount = Annotated[Person, Depends(pmmc_account)]
