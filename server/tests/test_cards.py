import pytest

from tests.conftest import login
from tests.test_coverage import PMMC, add

ASHA = login("asha@example.com")


@pytest.fixture
def ids(db):
    """Asha is on the team. There are two cards, two drives and a camera."""
    db.execute("insert into team.members (name, email) values ('Asha', 'asha@example.com')")
    items = (("SD card", "L2"), ("SD card", "L1"), ("Drive", "Pibox"), ("Drive", "Seagate"), ("Camera", "R10"))
    return {
        name: db.execute("insert into team.equipment (type, name) values (%s, %s) returning id", [type, name]).fetchone()[0]
        for type, name in items
    }


@pytest.fixture
def where(client, ids):
    """The names of the events on each card and drive."""
    def ask():
        items = client.get("/api/cards-and-drives", headers=ASHA).json()
        return {item["name"]: [event["name"] for event in item["events"]] for item in items}
    return ask


def test_a_card_from_event_to_drive(client, ids, where):
    dance, play = (add(client, name, day).json()["id"] for name, day in (("Dance", "2026-12-23"), ("Play", "2026-12-22")))
    for event in (dance, play, play):  # adding it twice changes nothing
        assert client.put(f"/api/events/{event}/cards/{ids['L1']}", headers=ASHA).status_code == 204
    client.put(f"/api/events/{dance}/cards/{ids['L2']}", headers=ASHA)
    assert where() == {"L1": ["Play", "Dance"], "L2": ["Dance"], "Pibox": [], "Seagate": []}

    url = f"/api/events/{dance}/cards/{ids['L1']}/transfer"
    both = [ids["Pibox"], ids["Seagate"]]
    assert sorted(client.post(url, json=both, headers=ASHA).json()) == sorted(both)
    assert where() == {"L1": ["Play"], "L2": ["Dance"], "Pibox": ["Dance"], "Seagate": ["Dance"]}
    assert client.post(url, json=both, headers=ASHA).status_code == 409  # someone was faster

    # The second card goes to one of the same drives. The other drive stays.
    second = client.post(f"/api/events/{dance}/cards/{ids['L2']}/transfer", json=both[:1], headers=ASHA)
    assert (second.status_code, second.json()) == (200, [])  # nothing new, so undo leaves the drives alone
    assert where() == {"L1": ["Play"], "L2": [], "Pibox": ["Dance"], "Seagate": ["Dance"]}


def test_fixing_mistakes(client, ids, where):
    event = add(client).json()["id"]
    card, pibox, seagate = (f"/api/events/{event}/{item}" for item in (f"cards/{ids['L1']}", f"drives/{ids['Pibox']}", f"drives/{ids['Seagate']}"))
    client.put(card, headers=ASHA)
    assert client.delete(card, headers=ASHA).status_code == 204
    assert where()["L1"] == []

    for drive in (pibox, pibox, seagate):
        assert client.put(drive, headers=ASHA).status_code == 204
    assert client.delete(pibox, headers=ASHA).status_code == 204
    assert (where()["Pibox"], where()["Seagate"]) == ([], ["Event"])


def test_a_refused_transfer_changes_nothing(client, ids, where):
    event = add(client).json()["id"]
    client.put(f"/api/events/{event}/cards/{ids['L1']}", headers=ASHA)
    before = where()
    for drives in ([], [ids["L2"]], [ids["Pibox"], ids["R10"]], [0]):
        answer = client.post(f"/api/events/{event}/cards/{ids['L1']}/transfer", json=drives, headers=ASHA)
        assert answer.status_code == 422, drives
    assert where() == before


def test_only_cards_hold_events_and_only_drives_store_them(client, ids):
    event = add(client).json()["id"]
    for wrong in (ids["Pibox"], ids["R10"], 0):
        answer = client.put(f"/api/events/{event}/cards/{wrong}", headers=ASHA)
        assert (answer.status_code, answer.json()["detail"]) == (422, "This SD card does not exist")
    answer = client.put(f"/api/events/{event}/drives/{ids['L1']}", headers=ASHA)
    assert (answer.status_code, answer.json()["detail"]) == (422, "This drive does not exist")


def test_deleted_events_and_strangers(client, ids, where):
    event = add(client).json()["id"]
    card = f"/api/events/{event}/cards/{ids['L1']}"
    client.put(card, headers=ASHA)
    client.delete(f"/api/events/{event}", headers=PMMC)
    assert where()["L1"] == []
    assert client.put(card, headers=ASHA).status_code == 404
    assert client.post(f"{card}/transfer", json=[ids["Pibox"]], headers=ASHA).status_code == 404
    assert client.put(f"/api/events/{event}/drives/{ids['Pibox']}", headers=ASHA).status_code == 404

    stranger = login("stranger@example.com")
    assert client.get("/api/cards-and-drives", headers=stranger).status_code == 403
    assert client.put(card, headers=stranger).status_code == 403
