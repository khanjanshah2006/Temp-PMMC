import pytest

from tests.conftest import login

PMMC = login("club@example.com")
EVENT = {"name": "Band night", "venue": "Ground", "starts_on": "2026-12-23", "ends_on": "2026-12-23", "start_time": "18:00:00"}
FEST = {"name": "Fest", "venue": "Campus", "is_fest": True, "starts_on": "2026-12-22", "ends_on": "2026-12-24"}


def add(client, details, **changes):
    answer = client.post("/api/events", json=details | changes, headers=PMMC)
    assert answer.status_code == 201, answer.text
    return answer.json()


def change(client, event, **changes):
    return client.put(f"/api/events/{event['id']}", json=event | changes, headers=PMMC)


def get(client, event):
    return client.get(f"/api/events/{event['id']}", headers=PMMC)


def test_add_and_change(client):
    event = add(client, EVENT, name="  Band night ", end_time="00:30:00")
    assert event | EVENT == event and event["end_time"] == "00:30:00" and event["covering"] == []
    changed = change(client, event, name="Open mic", start_time="19:00:00", end_time=None)
    assert changed.status_code == 200
    assert get(client, event).json() == changed.json() == event | {"name": "Open mic", "start_time": "19:00:00", "end_time": None}


@pytest.mark.parametrize(
    ("wrong", "message"),
    [
        ({"name": " "}, "Add a name"),
        ({"venue": ""}, "Add a venue"),
        ({"ends_on": "2026-12-22"}, "The last day is before the first day"),
        ({"start_time": None}, "Add a start time"),
        ({"start_time": None, "ends_on": "2026-12-24", "end_time": "20:00"}, "Add a start time"),
        ({"parent_event_id": 0}, "This is not a day of the fest. The fest may have been changed or deleted"),
    ],
)
def test_mistakes_are_explained(client, wrong, message):
    answer = client.post("/api/events", json=EVENT | wrong, headers=PMMC)
    assert (answer.status_code, answer.json()["detail"]) == (422, message)


def test_events_stay_within_their_fest(client):
    fest = add(client, FEST)
    first, last = (add(client, EVENT, parent_event_id=fest["id"], starts_on=day, ends_on=day) for day in ("2026-12-22", "2026-12-24"))
    ordinary = add(client, EVENT)
    for wrong in (
        {"parent_event_id": fest["id"], "starts_on": "2026-12-21"},
        {"parent_event_id": fest["id"], "ends_on": "2026-12-25"},
        {"parent_event_id": ordinary["id"]},
        {"parent_event_id": fest["id"], "is_fest": True},
    ):
        assert client.post("/api/events", json=EVENT | wrong, headers=PMMC).status_code == 422
    assert change(client, first, ends_on="2026-12-25").status_code == 422
    for wrong in ({"starts_on": "2026-12-23"}, {"ends_on": "2026-12-23"}, {"is_fest": False, "start_time": "10:00"}):
        assert change(client, fest, **wrong).json()["detail"] == "Some of its events are outside these dates"
    assert get(client, fest).json() == fest


def test_a_moved_fest_takes_its_events_along(client):
    fest = add(client, FEST)
    event = add(client, EVENT, parent_event_id=fest["id"])
    same_days = add(client, EVENT)  # not part of the fest
    assert change(client, fest, starts_on="2026-12-21").status_code == 200  # only longer
    assert get(client, event).json() == event
    assert change(client, fest, starts_on="2027-01-04", ends_on="2027-01-07").status_code == 200  # 14 days later
    assert get(client, event).json() == event | {"starts_on": "2027-01-06", "ends_on": "2027-01-06"}
    assert get(client, same_days).json() == same_days


def test_delete(client, db):
    fest = add(client, FEST)
    early, late = (add(client, EVENT, parent_event_id=fest["id"]) for _ in range(2))
    other = add(client, EVENT)
    for event in (early, fest):
        assert client.delete(f"/api/events/{event['id']}", headers=PMMC).status_code == 204
    left = client.get("/api/events?start=2026-12-01", headers=PMMC).json()
    assert [event["id"] for event in left] == [other["id"]]
    # Nothing is erased, and the fest can come back with only the events deleted along with it.
    times = dict(db.execute("select id, deleted_at from team.events").fetchall())
    assert times[fest["id"]] == times[late["id"]] != times[early["id"]] and times[other["id"]] is None
    for answer in (get(client, fest), change(client, fest), client.delete(f"/api/events/{late['id']}", headers=PMMC)):
        assert answer.status_code == 404
    assert client.post("/api/events", json=EVENT | {"parent_event_id": fest["id"]}, headers=PMMC).status_code == 422


def test_members_can_look_but_not_change(client, db):
    event = add(client, EVENT)
    db.execute("insert into team.members (name, email) values ('Asha', 'asha@example.com')")
    asha, url = login("asha@example.com"), f"/api/events/{event['id']}"
    assert client.get(url, headers=asha).json() == event
    for person, status in ((asha, 403), ({}, 401)):
        assert client.post("/api/events", json=EVENT, headers=person).status_code == status
        assert client.put(url, json=EVENT, headers=person).status_code == status
        assert client.delete(url, headers=person).status_code == status
    assert get(client, event).json() == event
