import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from app.commands.migrate import migrate
from app.core import security
from tests.conftest import login


@pytest.fixture
def asha(db):
    db.execute("insert into team.members (name, email) values ('Asha', 'asha@example.com')")


def me(client, headers=None):
    return client.get("/api/me", headers=headers)


def test_pmmc_account_gets_in(client):
    answer = me(client, login("Club@Example.com"))
    assert answer.json() == {"kind": "pmmc", "member_id": None, "name": "PMMC", "role": None, "email": "club@example.com"}


def test_member_gets_in(client, asha):
    answer = me(client, login("Asha@example.com")).json()
    assert (answer["kind"], answer["name"], answer["role"]) == ("member", "Asha", "Core member")


def test_stranger_is_refused(client):
    assert me(client, login("stranger@example.com")).status_code == 403


def test_past_member_is_refused_at_once(client, db, asha):
    headers = login("asha@example.com")
    assert me(client, headers).status_code == 200
    db.execute("update team.members set left_at = now()")
    assert me(client, headers).status_code == 403


@pytest.mark.parametrize(
    "headers",
    [
        None,
        {"Authorization": "Bearer nonsense"},
        login("club@example.com", key=ec.generate_private_key(ec.SECP256R1())),
        login("club@example.com", kid="unknown"),
        login("club@example.com", exp=time.time() - 60),
        login("club@example.com", aud="anon"),
        login("club@example.com", iss="https://other.supabase.co/auth/v1"),
        {"Authorization": "Bearer " + jwt.encode({"email": "club@example.com"}, None, "none")},
    ],
    ids=["no login", "nonsense", "forged", "unknown key", "expired", "wrong audience", "other project", "unsigned"],
)
def test_bad_logins_are_refused(client, headers):
    assert me(client, headers).status_code == 401


def test_only_google_logins_count(client):
    assert me(client, login("club@example.com", app_metadata={"provider": "email"})).status_code == 403


def test_supabase_out_of_reach(client, monkeypatch):
    def fail():
        raise jwt.PyJWKClientConnectionError("no network")

    monkeypatch.setattr(security.keys, "fetch_data", fail)
    security.keys.jwk_set_cache = None
    assert me(client, login("club@example.com")).status_code == 503


def test_migrations_run_once():
    assert migrate() == []


def test_other_database_users_see_nothing(db, asha):
    db.execute("create role browser; grant usage on schema team to browser; grant select on team.members to browser")
    db.execute("set role browser")
    assert db.execute("select * from team.members").fetchall() == []
    db.execute("reset role; drop owned by browser; drop role browser")
