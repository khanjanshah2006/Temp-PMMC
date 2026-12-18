"""Builds the database from the numbered files in server/migrations. Files already applied are skipped.

Run with: docker compose exec server python -m app.commands.migrate
"""
from pathlib import Path

from app.core import database


def migrate() -> list[str]:
    """Applies the new files, all or none, and returns their names."""
    applied = []
    with database.pool.connection() as connection, connection.transaction():
        connection.execute("create schema if not exists team")
        connection.execute("create table if not exists team.migrations (name text primary key)")
        connection.execute("alter table team.migrations enable row level security")
        done = {name for (name,) in connection.execute("select name from team.migrations")}
        for file in sorted(Path("migrations").glob("*.sql")):
            if file.name not in done:
                connection.execute(file.read_text("utf-8"))
                connection.execute("insert into team.migrations values (%s)", [file.name])
                applied.append(file.name)
    return applied


if __name__ == "__main__":
    with database.pool:
        print("Applied:", ", ".join(migrate()) or "nothing new")
