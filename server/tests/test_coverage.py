import pytest

from tests.conftest import login

PMMC = login("club@example.com")


@pytest.fixture
def team(db):
    """Asha and Bela are active. Chirag has left."""
    return {
        name: db.execute(
            "insert into team.members (name, email, left_at) values (%s, %s, %s) returning id",
            [name, f"{name.lower()}@example.com", left],
        ).fetchone()[0]
        for name, left in (("Bela", None), ("Asha", None), ("Chirag", "2026-12-01"))
    }


def add(client, name="Event", day="2026-12-23", start="18:00", end=None, last=None, **more):
    details = {"name": name, "venue": "Ground", "starts_on": day, "ends_on": last or day, "start_time": start, "end_time": end}
    return client.post("/api/events", json=details | more, headers=PMMC)


def cover(client, event, *members):
    return client.put(f"/api/events/{event['id']}/covering", json=members, headers=PMMC)


def test_only_active_members_can_be_chosen(client, team):
    asha, bela = ({"id": team[name], "name": name} for name in ("Asha", "Bela"))
    assert client.get("/api/members", headers=login("asha@example.com")).json() == [asha, bela]
    assert client.get("/api/members").status_code == 401


def test_choosing_who_covers(client, team):
    event = add(client, covering=[team["Asha"]]).json()
    assert event["covering"] == [{"id": team["Asha"], "name": "Asha"}]
    changed = cover(client, event, team["Bela"], team["Bela"])
    assert changed.status_code == 200
    assert changed.json() == event | {"covering": [{"id": team["Bela"], "name": "Bela"}]}

    url, form = f"/api/events/{event['id']}", event | {"name": "New name"}
    form.pop("covering")
    assert client.put(url, json=form, headers=PMMC).json()["covering"] == changed.json()["covering"]  # left out, so kept
    assert client.put(url, json=form | {"covering": []}, headers=PMMC).json()["covering"] == []


def test_someone_who_left_can_stay_but_not_be_added(client, team, db):
    event = add(client, covering=[team["Bela"]]).json()
    refused = cover(client, event, team["Asha"], team["Chirag"])
    assert (refused.status_code, refused.json()["detail"]) == (422, "Someone you chose is no longer on the team")
    assert client.get(f"/api/events/{event['id']}", headers=PMMC).json() == event  # nothing half saved
    assert add(client, covering=[0]).status_code == 422

    db.execute("update team.members set left_at = now() where id = %s", [team["Bela"]])
    kept = cover(client, event, team["Asha"], team["Bela"]).json()
    assert [member["name"] for member in kept["covering"]] == ["Asha", "Bela"]


def test_only_the_pmmc_account_chooses(client, team):
    event = add(client).json()
    url = f"/api/events/{event['id']}/covering"
    assert client.put(url, json=[team["Asha"]], headers=login("asha@example.com")).status_code == 403
    assert client.put("/api/events/0/covering", json=[], headers=PMMC).status_code == 404


@pytest.mark.parametrize(
    ("event", "asked", "clash"),
    [
        (("23", "18:00", "20:00"), ("23", "19:59", None), True),
        (("23", "18:00", "20:00"), ("23", "20:00", None), False),  # starts as the other ends
        (("23", "18:00", None), ("23", "19:59", "21:00"), True),  # no end time counts as 2 hours
        (("23", "18:00", None), ("23", "20:00", "21:00"), False),
        (("23", "21:00", "00:30"), ("24", "00:15", "02:00"), True),  # past midnight
        (("23", "21:00", "00:30"), ("24", "00:30", "02:00"), False),
        (("23", "23:00", None), ("24", "00:30", None), True),
        (("24", "18:00", None), ("23", "18:00", None), False),
    ],
)
def test_busy_by_time(client, team, event, asked, clash):
    day, start, end = event
    add(client, "Dance", f"2026-12-{day}", start, end, covering=[team["Asha"]])
    day, start, end = asked
    params = {"starts_on": f"2026-12-{day}", "ends_on": f"2026-12-{day}", "start_time": start, "end_time": end}
    answer = client.get("/api/events/busy", params={k: v for k, v in params.items() if v}, headers=PMMC)
    assert answer.status_code == 200
    assert [found["event"] for found in answer.json()] == (["Dance"] if clash else [])


def test_busy_with_long_events_fests_and_itself(client, team):
    camp = add(client, "Camp", "2026-12-22", "10:00", last="2026-12-24", covering=[team["Asha"], team["Bela"]]).json()
    fest = add(client, "Fest", "2026-12-20", None, last="2026-12-30", is_fest=True, covering=[team["Asha"]])
    assert fest.status_code == 201
    night = add(client, "Night", "2026-12-24", "21:00", parent_event_id=fest.json()["id"], covering=[team["Bela"]]).json()

    def busy_at(**params):
        return client.get("/api/events/busy", params=params, headers=PMMC).json()

    night_time = {"starts_on": "2026-12-24", "ends_on": "2026-12-24", "start_time": "21:00"}
    busy = {"event_id": night["id"], "event": "Camp", "starts_on": "2026-12-22", "start_time": "10:00:00"}
    # Busy all day on every day of the camp. The fest itself does not count, and neither does the event asked about.
    assert busy_at(**night_time, event_id=night["id"]) == [busy | {"member_id": id} for id in sorted((team["Asha"], team["Bela"]))]
    assert busy_at(starts_on="2026-12-25", ends_on="2026-12-25", start_time="00:00") == []
    client.delete(f"/api/events/{camp['id']}", headers=PMMC)
    assert busy_at(**night_time, event_id=night["id"]) == []


def test_clashes_of_an_event_and_of_a_fest(client, team):
    fest = add(client, "Fest", "2026-12-22", None, last="2026-12-24", is_fest=True).json()
    inside = {"parent_event_id": fest["id"]}
    dance = add(client, "Dance", "2026-12-23", "18:00", covering=[team["Asha"], team["Bela"]], **inside).json()
    play = add(client, "Play", "2026-12-23", "19:00", covering=[team["Asha"]], **inside).json()
    talk = add(client, "Talk", "2026-12-23", "18:30", covering=[team["Bela"]]).json()  # not in the fest
    add(client, "Quiz", "2026-12-24", "18:00", covering=[team["Asha"]], **inside)

    def clashes(event):
        answer = client.get(f"/api/events/{event['id']}/clashes", headers=login("asha@example.com"))
        return sorted((clash["event_id"], clash["member_id"], clash["event"]) for clash in answer.json())

    of_dance = [(dance["id"], team["Asha"], "Play"), (dance["id"], team["Bela"], "Talk")]
    of_play = [(play["id"], team["Asha"], "Dance")]
    assert clashes(dance) == sorted(of_dance)
    assert clashes(fest) == sorted(of_dance + of_play)
    assert clashes(talk) == [(talk["id"], team["Bela"], "Dance")]
    client.delete(f"/api/events/{dance['id']}", headers=PMMC)
    assert clashes(fest) == []
