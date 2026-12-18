import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from app.commands.migrate import migrate
from app.core import config, database, security
from app.main import app

# The tests empty the tables, so they only ever run on the temporary database.
if "@testdb:" not in config.DATABASE_URL:
    pytest.exit("Run the tests with: docker compose -f compose.test.yaml run --rm --build tests", 1)

OUR_KEY = ec.generate_private_key(ec.SECP256R1())


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as client:
        migrate()
        yield client


@pytest.fixture(autouse=True)
def db(client, monkeypatch):
    """An empty team list, and Supabase's public key replaced by ours."""
    public = jwt.algorithms.ECAlgorithm.to_jwk(OUR_KEY.public_key(), as_dict=True)
    monkeypatch.setattr(security.keys, "fetch_data", lambda: {"keys": [public | {"kid": "ours"}]})
    with database.pool.connection() as connection:
        connection.autocommit = True
        connection.execute(
            "truncate team.members, team.events, team.event_coverage, team.equipment,"
            " team.event_cards, team.event_drives, team.folders, team.parts, team.equipment_places"
        )
        yield connection
        connection.autocommit = False


def login(address, key=OUR_KEY, kid="ours", **changes):
    """The header a browser sends after logging in."""
    claims = {
        "email": address,
        "aud": "authenticated",
        "iss": security.ISSUER,
        "exp": time.time() + 3600,
        "app_metadata": {"provider": "google"},
    } | changes
    return {"Authorization": "Bearer " + jwt.encode(claims, key, "ES256", {"kid": kid})}
