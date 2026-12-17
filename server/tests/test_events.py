import psycopg
import pytest

from tests.conftest import login


def add(db, name, starts_on, ends_on=None, start_time="18:00", **more):
    event = {"name": name, "venue": "Ground", "starts_on": starts_on, "ends_on": ends_on or starts_on, "start_time": start_time} | more
    places = ", ".join(["%s"] * len(event))
    return db.execute(
        f"insert into team.events ({', '.join(event)}) values ({places}) returning id", list(event.values())
    ).fetchone()[0]


def names(client, **dates):
    answer = client.get("/api/events", params=dates, headers=login("club@example.com"))
    assert answer.status_code == 200
    return [event["name"] for event in answer.json()]


def test_one_event_with_everything(client, db):
    fest = add(db, "Fest", "2026-12-22", "2026-12-24", None, is_fest=True)
    event = add(db, "Band night", "2026-12-23", end_time="20:30", parent_event_id=fest)
    ids = [
        db.execute(
            "with m as (insert into team.members (name, email) values (%s, %s) returning id)"
            " insert into team.event_coverage select %s, id from m returning member_id",
            [name, f"{name.lower()}@example.com", event],
        ).fetchone()[0]
        for name in ("Zoya", "Asha")
    ]
    answer = client.get("/api/events?start=2026-12-01&end=2026-12-31", headers=login("asha@example.com")).json()
    assert [event["name"] for event in answer] == ["Fest", "Band night"]
    assert answer[1] == {
        "id": event,
        "name": "Band night",
        "venue": "Ground",
        "is_fest": False,
        "parent_event_id": fest,
        "starts_on": "2026-12-23",
        "ends_on": "2026-12-23",
        "start_time": "18:00:00",
        "end_time": "20:30:00",
        "covering": [{"id": ids[1], "name": "Asha"}, {"id": ids[0], "name": "Zoya"}],
        "mailed_at": None,
    }
    assert answer[0]["covering"] == []


def test_only_the_asked_dates(client, db):
    add(db, "Before", "2026-11-30")
    add(db, "Into it", "2026-11-29", "2026-12-01")
    add(db, "Evening", "2026-12-05", start_time="21:00", end_time="00:30")
    add(db, "Morning", "2026-12-05", start_time="09:00")
    add(db, "Last day", "2026-12-31")
    add(db, "After", "2027-01-01")
    assert names(client, start="2026-12-01", end="2026-12-31") == ["Into it", "Morning", "Evening", "Last day"]
    assert names(client, start="2026-12-31") == ["Last day", "After"]


def test_login_and_dates_are_needed(client):
    assert client.get("/api/events?start=2026-12-01").status_code == 401
    assert client.get("/api/events?start=soon", headers=login("club@example.com")).status_code == 422


@pytest.mark.parametrize(
    "wrong",
    [
        {"name": " "},
        {"ends_on": "2026-12-01"},
        {"start_time": None},
        {"start_time": None, "ends_on": "2026-12-06", "end_time": "17:00"},
        {"is_fest": True, "parent_event_id": 1},
    ],
)
def test_database_refuses_wrong_events(db, wrong):
    with pytest.raises(psycopg.errors.CheckViolation):
        add(db, **({"name": "Event", "starts_on": "2026-12-05"} | wrong))
