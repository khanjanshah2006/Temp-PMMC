from datetime import date, timedelta

from tests.conftest import login
from tests.test_coverage import PMMC, add

ASHA = login("asha@example.com")
SOON = str(date.today() + timedelta(days=3))


def add_member(client, name="Asha", email="Asha@Example.com ", role="Convenor", as_=PMMC):
    return client.post("/api/members", json={"name": name, "email": email, "role": role}, headers=as_)


def team(client):
    return {member["name"]: member for member in client.get("/api/members/team", headers=PMMC).json()}


def test_adding_and_changing_members(client):
    assert add_member(client).status_code == 204
    assert client.get("/api/members/team", headers=ASHA).status_code == 200  # everyone sees the team
    asha = team(client)["Asha"]
    assert asha | {"id": 0} == {
        "id": 0, "name": "Asha", "role": "Convenor", "email": "asha@example.com", "left_at": None,
        "has": [], "work": 0, "covering": 0,
    }
    assert client.get("/api/me", headers=ASHA).status_code == 200  # can log in at once
    assert add_member(client, "Bela", as_=ASHA).status_code == 403
    assert add_member(client, "Bela", "asha@example.com").json()["detail"].startswith("This student ID is already")
    assert add_member(client, "Bela", "club@example.com").json()["detail"].startswith("This is the PMMC account")
    assert add_member(client, " ", "b@example.com").json()["detail"] == "Add a name"
    assert add_member(client, "Bela", "bela").json()["detail"]== "Check the student ID"

    changed = {"name": "Asha K", "email": "ak@example.com", "role": "Core member"}
    assert client.put(f"/api/members/{asha['id']}", json=changed, headers=PMMC).status_code == 204
    assert team(client)["Asha K"]["email"] == "ak@example.com"
    assert client.get("/api/me", headers=ASHA).status_code == 403  # the old account is out
    assert client.put("/api/members/0", json=changed, headers=PMMC).status_code == 404


def test_team_order(client):
    for name, id_, role in [("Esha", "202301005", "Core member"), ("Dev", "202301001", "Dy. Convenor"),
                            ("Chirag", "202301002", "Core member"), ("Bela", "202301009", "Convenor")]:
        add_member(client, name, f"{id_}@dau.ac.in", role)
    assert list(team(client)) == ["Bela", "Dev", "Chirag", "Esha"]
    assert [m["name"] for m in client.get("/api/members", headers=PMMC).json()] == ["Bela", "Dev", "Chirag", "Esha"]


def test_removing_waits_for_handing_over(client, db):
    add_member(client)
    add_member(client, "Bela", "bela@example.com")
    asha, bela = (team(client)[name]["id"] for name in ("Asha", "Bela"))
    remove = lambda: client.post(f"/api/members/{asha}/remove", headers=PMMC)  # noqa: E731

    add(client, "Past", "2026-01-01", covering=[asha])
    soon = add(client, "Soon", SOON, covering=[asha]).json()
    client.post("/api/equipment", json={"name": "R6 bag", "type": "Bag", "member_id": asha}, headers=PMMC)
    folder = db.execute("insert into team.folders (event_id) values (%s) returning id", [soon["id"]]).fetchone()[0]
    db.execute("insert into team.parts (folder_id, assignee_id) values (%s, %s), (%s, %s)", [folder, asha, folder, asha])
    db.execute("update team.parts set status = 'uploaded' where id = (select min(id) from team.parts)")

    assert {key: team(client)["Asha"][key] for key in ("has", "work", "covering")} == {"has": ["R6 bag"], "work": 1, "covering": 1}
    assert remove().json()["detail"] == "Asha still has equipment, work or upcoming events. Hand them over first"

    place = client.get("/api/equipment", headers=ASHA).json()[0]["places"][0]["id"]
    client.post(f"/api/equipment/places/{place}/move", json={"member_id": bela}, headers=PMMC)
    db.execute("update team.parts set assignee_id = %s where status <> 'uploaded'", [bela])
    client.put(f"/api/events/{soon['id']}/covering", json=[bela], headers=PMMC)
    assert remove().status_code == 204

    assert team(client)["Asha"]["left_at"] is not None
    assert client.get("/api/me", headers=ASHA).status_code == 403
    assert [member["name"] for member in client.get("/api/members", headers=PMMC).json()] == ["Bela"]
    assert client.put(f"/api/events/{soon['id']}/covering", json=[asha], headers=PMMC).status_code == 422

    assert client.post(f"/api/members/{asha}/back", headers=PMMC).status_code == 204
    assert client.get("/api/me", headers=ASHA).status_code == 200
    assert client.post(f"/api/members/{asha}/remove", headers=ASHA).status_code == 403
    assert client.post("/api/members/0/back", headers=PMMC).status_code == 404
