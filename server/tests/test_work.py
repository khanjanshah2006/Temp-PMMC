from tests.test_coverage import PMMC, add, team
from tests.test_folders import ASHA, add_folder, change, event, folders, ids, set_status


def work(client, as_=PMMC):
    """What each event shows, as "camera number assignee"."""
    answer = client.get("/api/work", headers=as_)
    assert answer.status_code == 200
    return {
        event["name"]: [
            " ".join([folder["camera"] or "Videos", str(part["number"]), (part["assignee"] or {"name": "nobody"})["name"]])
            for folder in event["folders"] for part in folder["parts"]
        ]
        for event in answer.json()
    }


def mail(client, event, as_=PMMC):
    return client.put(f"/api/events/{event}/mailed", headers=as_).status_code


def mailed_at(client, event):
    return client.get(f"/api/events/{event}", headers=ASHA).json()["mailed_at"]


def test_the_work_list(client, ids):
    old, late, early = (
        add(client, name, day, start).json()["id"]
        for name, day, start in (("Old", "2026-11-01", "18:00"), ("Late", "2026-12-23", "20:00"), ("Early", "2026-12-23", "09:00"))
    )
    add(client, "Without folders")
    add_folder(client, old, who=ids["Bela"])
    add_folder(client, old, ids["R10"])
    add_folder(client, early, ids["R6"], who=ids["Asha"])
    add_folder(client, late, ids["R6"], who=ids["Bela"])
    folder = folders(client, late)[0]
    client.post(f"/api/folders/{folder['id']}/parts", headers=PMMC)
    change(client, folders(client, late)[0]["parts"][1], assignee_id=ids["Asha"])

    everything = work(client)
    assert everything == {"Late": ["R6 1 Bela", "R6 2 Asha"], "Early": ["R6 None Asha"], "Old": ["R10 None nobody", "Videos None Bela"]}
    assert list(everything) == ["Late", "Early", "Old"]

    # A member gets only their own, and still sees that it is part 2.
    assert work(client, ASHA) == {"Late": ["R6 2 Asha"], "Early": ["R6 None Asha"]}

    client.delete(f"/api/events/{late}", headers=PMMC)
    assert list(work(client)) == ["Early", "Old"]


def test_work_shows_the_fest(client, ids):
    fest = add(client, "Tarang", "2026-12-22", None, last="2026-12-24", is_fest=True).json()["id"]
    inside = add(client, "Band night", "2026-12-23", parent_event_id=fest).json()["id"]
    for event in (fest, inside):
        add_folder(client, event)
    band, tarang = client.get("/api/work", headers=PMMC).json()
    assert (band["fest"], tarang["fest"]) == ({"name": "Tarang", "starts_on": "2026-12-22"}, None)
    assert band["folders"] == folders(client, inside)


def test_mailed_only_when_everything_is_uploaded(client, ids, event):
    assert mail(client, event) == 422  # no folders
    for camera in (ids["R10"], ids["R6"]):
        add_folder(client, event, camera, who=ids["Asha"])
    first, second = (folder["parts"][0] for folder in folders(client, event))
    set_status(client, first, "uploaded")
    assert mail(client, event) == 422
    assert mailed_at(client, event) is None
    set_status(client, second, "uploaded")
    assert mail(client, event, ASHA) == 403
    assert mail(client, event) == 204

    # Marking again, or adding work later, keeps the first date.
    when = mailed_at(client, event)
    assert when and mail(client, event) == 204
    add_folder(client, event)
    assert mailed_at(client, event) == when == client.get("/api/work", headers=PMMC).json()[0]["mailed_at"]

    url = f"/api/events/{event}/mailed"
    assert client.delete(url, headers=ASHA).status_code == 403
    assert client.delete(url, headers=PMMC).status_code == 204
    assert mailed_at(client, event) is None


def test_removed_work_does_not_hold_up_the_email(client, ids, event):
    for camera in (ids["R10"], ids["R6"]):
        add_folder(client, event, camera, who=ids["Asha"])
    r10, r6 = folders(client, event)
    set_status(client, r10["parts"][0], "uploaded")
    client.post(f"/api/folders/{r10['id']}/parts", headers=PMMC)
    client.delete(f"/api/folders/{r6['id']}", headers=PMMC)
    assert mail(client, event) == 422  # the new part is left
    client.delete(f"/api/parts/{folders(client, event)[0]['parts'][1]['id']}", headers=PMMC)
    assert mail(client, event) == 204

    client.delete(f"/api/events/{event}", headers=PMMC)
    assert mail(client, event) == 404
    assert client.delete(f"/api/events/{event}/mailed", headers=PMMC).status_code == 404
