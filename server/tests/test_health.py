import pytest
from fastapi.testclient import TestClient

from app import database
from app.main import app

client = TestClient(app)


def test_server_is_running():
    answer = client.get("/api/health")
    assert answer.status_code == 200
    assert answer.json() == {"ok": True}


@pytest.mark.parametrize("connected, status", [(True, 200), (False, 503)])
def test_database_health(monkeypatch, connected, status):
    monkeypatch.setattr(database, "pool", object())
    monkeypatch.setattr(database, "is_connected", lambda: connected)
    assert client.get("/api/health/database").status_code == status


def test_missing_settings_are_explained(monkeypatch):
    monkeypatch.setattr(database, "pool", None)
    answer = client.get("/api/health/database")
    assert answer.status_code == 503
    assert "server/.env" in answer.json()["detail"]
