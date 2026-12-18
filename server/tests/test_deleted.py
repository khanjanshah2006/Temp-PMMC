from tests.conftest import login
from tests.test_coverage import PMMC, add, team  # noqa: F401  (team is a fixture)
from tests.test_folders import add_folder, folders, ids  # noqa: F401  (ids is a fixture)

ASHA = login("asha@example.com")


def deleted(client):
    return [(item["kind"], item["name"], item["what"], item["event"]) for item in client.get("/api/deleted", headers=ASHA).json()]


def restore(client, kind, item_id, name=None, as_=PMMC):
    return client.post(f"/api/deleted/{kind}/{item_id}/restore", json={"name": name} if name else None, headers=as_)


def test_a_fest_comes_back_with_the_events_deleted_with_it(client, ids):
    fest = add(client, "Tarang", "2026-12-23", None, last="2026-12-25", is_fest=True).json()["id"]
    first, second = (add(client, name, "2026-12-24", parent_event_id=fest).json()["id"] for name in ("Solo", "Band"))
    client.delete(f"/api/events/{first}", headers=PMMC)
    client.delete(f"/api/events/{fest}", headers=PMMC)
    assert deleted(client) == [("event", "Tarang", "Fest", None), ("event", "Solo", "Event", None)]

    assert restore(client, "event", fest, as_=ASHA).status_code == 403
    assert restore(client, "event", fest).status_code == 204
    assert client.get(f"/api/events/{second}", headers=ASHA).status_code == 200
    assert client.get(f"/api/events/{first}", headers=ASHA).status_code == 404  # deleted before, on its own
    assert restore(client, "event", first).status_code == 204
    assert deleted(client) == []
    assert restore(client, "event", first).status_code == 404


def test_an_event_waits_for_its_deleted_card(client, db, ids):
    fest = add(client, "Tarang", "2026-12-23", None, last="2026-12-25", is_fest=True).json()["id"]
    event = add(client, "Solo", "2026-12-24", parent_event_id=fest).json()["id"]
    client.put(f"/api/events/{event}/cards/{ids['L1']}", headers=PMMC)
    client.delete(f"/api/events/{fest}", headers=PMMC)
    db.execute("update team.equipment set deleted_at = now() where name = 'L1'")
    assert restore(client, "event", fest).json()["detail"] == "Its photos are still on L1, which was deleted. Restore it first"
    assert restore(client, "equipment", ids["L1"]).status_code == 204
    assert restore(client, "event", fest).status_code == 204


def test_folders_and_parts(client, ids):
    event = add(client, "Battle of Bands").json()["id"]
    add_folder(client, event, ids["R10"], "stage")
    [folder] = folders(client, event)
    client.post(f"/api/folders/{folder['id']}/parts", headers=PMMC)
    second = folders(client, event)[0]["parts"][1]["id"]
    client.patch(f"/api/parts/{second}", json={"description": "photos 401 on"}, headers=PMMC)
    client.delete(f"/api/parts/{second}", headers=PMMC)
    assert deleted(client) == [("part", "R10, stage, photos 401 on", "Part", "Battle of Bands")]
    assert restore(client, "part", second).status_code == 204
    assert len(folders(client, event)[0]["parts"]) == 2

    client.delete(f"/api/folders/{folder['id']}", headers=PMMC)
    assert deleted(client) == [("folder", "R10, stage", "Folder", "Battle of Bands")]
    add_folder(client, event, ids["R10"], "Stage")  # the same folder again, meanwhile
    assert restore(client, "folder", folder["id"]).json()["detail"].startswith("This folder is already there")


def test_equipment_comes_back_in_storage(client, db):
    asha = db.execute("insert into team.members (name, email) values ('Asha', 'asha@example.com') returning id").fetchone()[0]
    client.post("/api/equipment", json={"name": "LP-E6", "type": "Battery", "member_id": asha, "quantity": 3}, headers=PMMC)
    [item] = client.get("/api/equipment", headers=ASHA).json()
    place = item["places"][0]["id"]
    assert client.delete(f"/api/equipment/places/{place}?quantity=3", headers=PMMC).status_code == 204
    assert deleted(client) == [("equipment", "LP-E6", "Battery", None)]
    assert client.post(f"/api/equipment/places/{place}/move", json={}, headers=PMMC).status_code == 409  # a page opened before

    client.post("/api/equipment", json={"name": "lp-e6", "type": "Battery"}, headers=PMMC)
    assert restore(client, "equipment", item["id"]).json()["detail"] == "Another item of this type has this name. Choose another name"
    assert restore(client, "equipment", item["id"], " LP-E6 old ").status_code == 204
    back = next(one for one in client.get("/api/equipment", headers=ASHA).json() if one["id"] == item["id"])
    assert (back["name"], [(spot["member"], spot["inside_id"], spot["quantity"]) for spot in back["places"]]) == ("LP-E6 old", [(None, None, 3)])


def test_erased_after_30_days(client, db, ids):
    kept, gone = (add(client, name, covering=[ids["Asha"]]).json()["id"] for name in ("Kept", "Gone"))
    for event in (kept, gone):
        add_folder(client, event, ids["R10"])
    client.put(f"/api/events/{gone}/cards/{ids['L1']}", headers=PMMC)
    client.delete(f"/api/events/{gone}", headers=PMMC)
    db.execute("update team.equipment set deleted_at = now() where name in ('R10', 'R6')")  # R10 still has a folder
    db.execute("update team.events set deleted_at = now() - interval '31 days' where id = %s", [gone])
    db.execute("update team.equipment set deleted_at = now() - interval '31 days' where deleted_at is not null")

    assert deleted(client) == []
    count = lambda table: db.execute(f"select count(*) from team.{table}").fetchone()[0]  # noqa: E731
    assert [count(table) for table in ("events", "folders", "parts", "event_coverage", "event_cards")] == [1, 1, 1, 1, 0]
    assert [name for name, in db.execute("select name from team.equipment order by name")] == ["L1", "R10"]
    assert folders(client, kept)[0]["camera"] == "R10"
    assert restore(client, "equipment", ids["R10"]).status_code == 404
