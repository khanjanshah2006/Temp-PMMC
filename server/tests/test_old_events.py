from tests.test_cards import ASHA, ids
from tests.test_coverage import PMMC, add


def old(client, name="Hackout'24", drives=(), as_=PMMC):
    return client.post("/api/old-events", json={"name": name, "date": "2024-03-09", "drive_ids": list(drives)}, headers=as_)


def stored(client):
    """Each event on a drive or card, as the search finds it."""
    items = client.get("/api/cards-and-drives", headers=ASHA).json()
    return {event["name"]: (event["is_old"], event["fest"]) for item in items for event in item["events"]}


def test_an_old_event_only_shows_where_its_data_is(client, ids):
    pibox, seagate = ids["Pibox"], ids["Seagate"]
    assert old(client, " Hackout'24 ", [pibox, seagate, pibox]).status_code == 204  # the same drive twice is no problem
    items = client.get("/api/cards-and-drives", headers=ASHA).json()
    on = {item["name"]: [(event["name"], event["starts_on"]) for event in item["events"]] for item in items}
    assert on["Pibox"] == on["Seagate"] == [("Hackout'24", "2024-03-09")]
    (event_id,) = {event["id"] for item in items for event in item["events"]}

    # Not in the calendar, and nothing can be added to it.
    assert client.get("/api/events?start=2024-01-01", headers=ASHA).json() == []
    assert client.get(f"/api/events/{event_id}", headers=ASHA).status_code == 404
    assert client.put(f"/api/events/{event_id}/cards/{ids['L1']}", headers=ASHA).status_code == 404

    assert client.delete(f"/api/events/{event_id}", headers=PMMC).status_code == 204
    assert stored(client) == {}


def test_search_sees_old_events_and_fests(client, ids):
    old(client, drives=[ids["Pibox"]])
    tarang = add(client, "Tarang", "2026-12-22", None, last="2026-12-24", is_fest=True).json()["id"]
    band = add(client, "Band night", "2026-12-23", parent_event_id=tarang).json()["id"]
    client.put(f"/api/events/{band}/cards/{ids['L1']}", headers=ASHA)
    assert stored(client) == {"Hackout'24": (True, None), "Band night": (False, {"name": "Tarang", "starts_on": "2026-12-22"})}


def test_what_is_refused(client, ids):
    assert old(client, drives=[ids["Pibox"]], as_=ASHA).status_code == 403  # only the PMMC account adds events
    for name, drives, problem in (
        ("Hackout'24", [], None),
        (" ", [ids["Pibox"]], "Add a name"),
        ("Hackout'24", [ids["L1"]], "This drive does not exist"),
    ):
        answer = old(client, name, drives)
        assert answer.status_code == 422
        assert problem is None or answer.json()["detail"] == problem
    assert stored(client) == {}
