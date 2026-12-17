import pytest

from tests.conftest import login
from tests.test_coverage import PMMC, add, team

ASHA = login("asha@example.com")


@pytest.fixture
def ids(db, team):
    """The team, two cameras and a card."""
    items = (("Camera", "R6"), ("Camera", "R10"), ("SD card", "L1"))
    return team | {
        name: db.execute("insert into team.equipment (type, name) values (%s, %s) returning id", [type, name]).fetchone()[0]
        for type, name in items
    }


@pytest.fixture
def event(client, ids):
    return add(client).json()["id"]


def add_folder(client, event, camera=None, label="", who=None, as_=PMMC):
    body = {"camera_id": camera, "label": label, "assignee_id": who}
    return client.post(f"/api/events/{event}/folders", json=body, headers=as_)


def folders(client, event):
    return client.get(f"/api/events/{event}/folders", headers=ASHA).json()


def part(client, event):
    """The only part of the only folder."""
    [[only]] = [folder["parts"] for folder in folders(client, event)]
    return only


def change(client, part, as_=PMMC, **what):
    return client.patch(f"/api/parts/{part['id']}", json=what, headers=as_)


def set_status(client, part, status, as_=PMMC):
    return client.put(f"/api/parts/{part['id']}/status", json=status, headers=as_)


def test_adding_folders(client, ids, event):
    assert [camera["name"] for camera in client.get("/api/cameras", headers=ASHA).json()] == ["R10", "R6"]
    for camera, label, who in ((None, "", ids["Bela"]), (ids["R6"], "", None), (ids["R10"], " Stage ", None), (ids["R10"], "", None)):
        assert add_folder(client, event, camera, label, who).status_code == 204
    found = folders(client, event)
    assert [(folder["camera"], folder["label"]) for folder in found] == [("R10", ""), ("R10", "Stage"), ("R6", ""), (None, "")]
    [videos] = found[-1]["parts"]
    assert videos | {"id": 0} == {"id": 0, "number": None, "description": "", "assignee": {"id": ids["Bela"], "name": "Bela"}, "status": "pending"}
    assert found[0]["parts"][0]["assignee"] is None


def test_folders_that_are_refused(client, ids, event):
    add_folder(client, event, ids["R10"], "stage")
    add_folder(client, event)
    for camera, label, who, why in (
        (ids["R10"], "Stage", None, "already added"),
        (None, "", None, "already added"),
        (None, "stage", None, "no label"),
        (ids["L1"], "", None, "camera does not exist"),
        (0, "", None, "camera does not exist"),
        (ids["R6"], "", ids["Chirag"], "no longer on the team"),
        (ids["R6"], "", 0, "no longer on the team"),
    ):
        answer = add_folder(client, event, camera, label, who)
        assert answer.status_code == 422 and why in answer.json()["detail"], (camera, label, who)
    assert len(folders(client, event)) == 2


def test_removing_a_folder(client, ids, event):
    add_folder(client, event, ids["R10"])
    old = part(client, event)
    url = f"/api/folders/{folders(client, event)[0]['id']}"
    assert client.delete(url, headers=PMMC).status_code == 204
    assert folders(client, event) == []
    assert client.delete(url, headers=PMMC).status_code == 404
    assert client.post(f"{url}/parts", headers=PMMC).status_code == 404
    assert set_status(client, old, "pending").status_code == 404
    assert add_folder(client, event, ids["R10"]).status_code == 204  # the same one can be added again


def test_splitting_a_folder(client, ids, event):
    add_folder(client, event, ids["R10"], who=ids["Asha"])
    [folder] = folders(client, event)
    assert client.post(f"/api/folders/{folder['id']}/parts", headers=PMMC).status_code == 204
    first, second = folders(client, event)[0]["parts"]
    assert first == folder["parts"][0] | {"number": 1}
    assert (second["number"], second["assignee"], second["status"]) == (2, None, "pending")

    assert change(client, second, description=" photos 401 to 820 ", assignee_id=ids["Bela"]).status_code == 204
    second = folders(client, event)[0]["parts"][1]
    assert (second["description"], second["assignee"]["name"]) == ("photos 401 to 820", "Bela")

    assert client.delete(f"/api/parts/{first['id']}", headers=PMMC).status_code == 204
    assert client.delete(f"/api/parts/{first['id']}", headers=PMMC).status_code == 404
    assert client.delete(f"/api/parts/{second['id']}", headers=PMMC).status_code == 422  # the only one left
    assert part(client, event) == second | {"number": None}  # not split any more


def test_videos_cannot_be_split(client, event):
    add_folder(client, event)
    [videos] = folders(client, event)
    assert client.post(f"/api/folders/{videos['id']}/parts", headers=PMMC).status_code == 422
    assert folders(client, event) == [videos]


def test_status_needs_a_person_and_can_go_back(client, ids, event):
    add_folder(client, event, ids["R10"])
    work = part(client, event)
    assert set_status(client, work, "in_progress").status_code == 422
    change(client, work, assignee_id=ids["Bela"])
    for status in ("uploaded", "in_progress"):
        assert set_status(client, work, status).status_code == 204
        assert part(client, event)["status"] == status
    assert set_status(client, work, "mailed").status_code == 422
    assert change(client, work, assignee_id=None).status_code == 422  # it has started
    set_status(client, work, "pending")
    assert change(client, work, assignee_id=None).status_code == 204
    assert part(client, event)["assignee"] is None


def test_changing_one_thing_keeps_the_other(client, ids, event):
    add_folder(client, event, ids["R10"])
    work = part(client, event)
    for what in ({"description": "photos 1 to 400"}, {"assignee_id": ids["Asha"]}, {}):
        assert change(client, work, **what).status_code == 204
    asha = {"id": ids["Asha"], "name": "Asha"}
    assert part(client, event) == work | {"description": "photos 1 to 400", "assignee": asha}
    change(client, work, description="")  # the text can be cleared
    assert part(client, event) == work | {"assignee": asha}


def test_someone_who_left_keeps_their_work_but_gets_no_more(client, ids, event, db):
    add_folder(client, event, ids["R10"], who=ids["Bela"])
    work = part(client, event)
    db.execute("update team.members set left_at = now() where id = %s", [ids["Bela"]])
    assert change(client, work, description="stage", assignee_id=ids["Bela"]).status_code == 204
    assert change(client, work, assignee_id=ids["Chirag"]).status_code == 422
    assert part(client, event)["assignee"]["name"] == "Bela"


def test_members_change_only_the_status_of_their_own_work(client, ids, event):
    add_folder(client, event, ids["R10"], who=ids["Asha"])
    mine, bela = part(client, event), login("bela@example.com")
    assert set_status(client, mine, "in_progress", ASHA).status_code == 204
    assert set_status(client, mine, "uploaded", bela).status_code == 403

    folder = folders(client, event)[0]
    assert add_folder(client, event, ids["R6"], as_=ASHA).status_code == 403
    assert change(client, mine, ASHA, assignee_id=ids["Bela"]).status_code == 403
    assert client.post(f"/api/folders/{folder['id']}/parts", headers=ASHA).status_code == 403
    assert client.delete(f"/api/folders/{folder['id']}", headers=ASHA).status_code == 403
    assert client.delete(f"/api/parts/{mine['id']}", headers=ASHA).status_code == 403
    assert folders(client, event) == [folder]

    stranger = login("stranger@example.com")
    for url in ("/api/cameras", f"/api/events/{event}/folders"):
        assert client.get(url, headers=stranger).status_code == 403
    assert set_status(client, mine, "uploaded", stranger).status_code == 403

    # Work nobody has is not a member's to change either.
    client.put(f"/api/parts/{mine['id']}/status", json="pending", headers=PMMC)
    change(client, mine, assignee_id=None)
    assert set_status(client, mine, "pending", ASHA).status_code == 403


def test_a_deleted_event_takes_its_folders(client, ids, event):
    add_folder(client, event, ids["R10"], who=ids["Asha"])
    [folder] = folders(client, event)
    client.delete(f"/api/events/{event}", headers=PMMC)
    assert folders(client, event) == []
    assert add_folder(client, event, ids["R6"]).status_code == 404
    assert client.delete(f"/api/folders/{folder['id']}", headers=PMMC).status_code == 404
    assert set_status(client, folder["parts"][0], "uploaded", ASHA).status_code == 404
