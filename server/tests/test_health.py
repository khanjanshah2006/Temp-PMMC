import os
import subprocess
import sys

import psycopg

from app.core import database


def test_health(client):
    assert client.get("/api/health").json() == {"ok": True}
    assert client.get("/api/health/database").json() == {"ok": True}


def test_database_out_of_reach(client, monkeypatch):
    def fail():
        raise psycopg.OperationalError

    monkeypatch.setattr(database.pool, "connection", fail)
    assert client.get("/api/health/database").status_code == 503


def test_missing_settings_are_named():
    answer = subprocess.run(
        [sys.executable, "-c", "import app.main"], env=os.environ | {"PMMC_EMAIL": ""}, capture_output=True, text=True
    )
    assert answer.stderr.strip() == "Missing in server/.env: PMMC_EMAIL"
