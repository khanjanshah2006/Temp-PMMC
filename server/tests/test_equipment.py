import pytest

from tests.conftest import login
from tests.test_coverage import PMMC, add

ASHA = login("asha@example.com")


@pytest.fixture
def asha(db):
    return db.execute("insert into team.members (name, email) values ('Asha', 'asha@example.com') returning id").fetchone()[0]


@pytest.fixture
def gear(client):
    """Adds items as the PMMC account. Returns where everything is: {name: {place: quantity}}."""
    def add(name, type, **where):
        return client.post("/api/equipment", json={"name": name, "type": type} | where, headers=PMMC)

    def places():
        items = client.get("/api/equipment", headers=ASHA).json()
        names = {item["id"]: item["name"] for item in items}

        def place(spot):
            return spot["member"]["name"] if spot["member"] else names.get(spot["inside_id"], "storage")
        return {item["name"]: {place(spot): spot["quantity"] for spot in item["places"]} for item in items}

    def ids():
        """The place id of each named item, and of each counted item's first place."""
        return {item["name"]: item["places"][0]["id"] for item in client.get("/api/equipment", headers=ASHA).json()}

    add.places, add.ids = places, ids
    return add


def test_adding_and_moving(client, asha, gear):
    assert gear("R6 bag", "Bag").status_code == 204
    bag = {item["name"]: item["id"] for item in client.get("/api/equipment", headers=ASHA).json()}["R6 bag"]
    gear("Seagate 5 TB", "Drive", member_id=asha)
    drive = gear.ids()["Seagate 5 TB"]
    gear("Canon R6", "Camera", inside_id=bag)
    gear("LP-E6 battery", "Battery", quantity=3)
    assert gear("lp-e6 battery", "Battery", quantity=2, inside_id=bag).status_code == 204  # adds to the same line
    assert gear.places() == {
        "Canon R6": {"R6 bag": 1}, "LP-E6 battery": {"storage": 3, "R6 bag": 2},
        "R6 bag": {"storage": 1}, "Seagate 5 TB": {"Asha": 1},
    }

    # Asha takes the bag, and 2 batteries from storage. The camera and batteries in the bag go with the bag.
    move = lambda place, **to: client.post(f"/api/equipment/places/{place}/move", json=to, headers=ASHA)
    assert move(gear.ids()["R6 bag"], member_id=asha).status_code == 204
    assert move(gear.ids()["LP-E6 battery"], quantity=2, member_id=asha).status_code == 204
    places = gear.places()
    assert (places["R6 bag"], places["Canon R6"], places["LP-E6 battery"]) == ({"Asha": 1}, {"R6 bag": 1}, {"storage": 1, "R6 bag": 2, "Asha": 2})

    # The last one in storage joins the two in the bag. The total stays 5.
    assert move(gear.ids()["LP-E6 battery"], inside_id=bag).status_code == 204
    assert gear.places()["LP-E6 battery"] == {"R6 bag": 3, "Asha": 2}

    # Moving the drive back to storage. Its place id was taken, so moving it again from there is refused.
    assert move(drive).status_code == 204
    answer = move(drive, member_id=asha)
    assert (answer.status_code, answer.json()["detail"]) == (409, "Someone has just moved it. Look where it is now")


def test_what_can_hold_what(client, asha, gear):
    gear("R6 bag", "Bag")
    gear("R10 bag", "Bag")
    gear("Pibox", "Drive")
    gear("L1", "SD card")
    gear("Canon R10", "Camera")
    gear("Tripod", "Tripod", quantity=2)
    ids = {item["name"]: item["id"] for item in client.get("/api/equipment", headers=ASHA).json()}
    places = gear.ids()
    before = gear.places()

    def refused(answer, detail, status=422):
        assert (answer.status_code, answer.json()["detail"]) == (status, detail)

    move = lambda place, **to: client.post(f"/api/equipment/places/{places[place]}/move", json=to, headers=ASHA)
    refused(move("R6 bag", inside_id=ids["R10 bag"]), "A bag cannot go inside another bag")
    refused(move("Canon R10", inside_id=ids["Pibox"]), "A drive's case holds only SD cards")
    refused(move("Canon R10", inside_id=ids["Tripod"]), "Only a bag or a drive's case can hold other items")
    refused(move("Canon R10", inside_id=0), "This bag or drive does not exist")
    refused(move("Canon R10", member_id=asha, inside_id=ids["R6 bag"]), "Choose a person or a bag, not both")
    refused(move("Tripod", quantity=3, member_id=asha), "Only 2 are there")
    refused(move("Tripod", member_id=0), "The person you chose is no longer on the team")
    refused(gear("canon r10", "Camera"), "canon r10 is already on the list")
    refused(gear("Tripod", "Gimbal"), "Tripod is already on the list")
    refused(gear("Canon R6", "Camera", quantity=2), "Add one at a time: each camera, SD card, drive and bag has its own name")
    refused(gear(" ", "Other"), "Add a name")
    assert gear.places() == before

    # An SD card can go in a drive's case, and a drive in a bag.
    assert move("L1", inside_id=ids["Pibox"]).status_code == 204
    assert move("Pibox", inside_id=ids["R6 bag"]).status_code == 204
    assert (gear.places()["L1"], gear.places()["Pibox"]) == ({"Pibox": 1}, {"R6 bag": 1})


def test_who_can_do_what(client, asha, gear):
    gear("Tripod", "Tripod")
    place = gear.ids()["Tripod"]
    assert client.post("/api/equipment", json={"name": "Boya mic", "type": "Mic"}, headers=ASHA).status_code == 403
    stranger = login("stranger@example.com")
    assert client.get("/api/equipment", headers=stranger).status_code == 403
    assert client.post(f"/api/equipment/places/{place}/move", json={}, headers=stranger).status_code == 403


def test_deleting(client, asha, gear):
    gear("R6 bag", "Bag")
    gear("Pibox", "Drive")
    ids = {item["name"]: item["id"] for item in client.get("/api/equipment", headers=ASHA).json()}
    gear("L1", "SD card", inside_id=ids["Pibox"])
    gear("Canon R6", "Camera", inside_id=ids["R6 bag"])
    gear("LP-E6 battery", "Battery", quantity=3)
    gear("LP-E6 battery", "Battery", quantity=1, member_id=asha)
    ids = {item["name"]: item["id"] for item in client.get("/api/equipment", headers=ASHA).json()}
    places = gear.ids()
    remove = lambda name, quantity=1, who=PMMC: client.delete(f"/api/equipment/places/{places[name]}?quantity={quantity}", headers=who)

    # One battery died: 2 are left in storage, and the one with Asha stays.
    assert remove("LP-E6 battery").status_code == 204
    assert gear.places()["LP-E6 battery"] == {"storage": 2, "Asha": 1}
    assert remove("LP-E6 battery", 3).json()["detail"] == "Only 2 are there"
    assert remove("LP-E6 battery", who=ASHA).status_code == 403

    # Full bags, drive cases and cards with data are refused.
    assert remove("R6 bag").json()["detail"] == "Take everything out of R6 bag first"
    assert remove("Pibox").json()["detail"] == "Take everything out of Pibox first"
    event = add(client).json()["id"]
    client.put(f"/api/events/{event}/cards/{ids['L1']}", headers=ASHA)
    assert remove("L1").json()["detail"] == "L1 still holds data. Transfer it first"
    client.post(f"/api/events/{event}/cards/{ids['L1']}/transfer", json=[ids["Pibox"]], headers=ASHA)

    # Emptied, everything goes. A deleted item is hidden everywhere, and its name is free again.
    for name in ("L1", "Pibox", "Canon R6", "R6 bag"):
        assert remove(name).status_code == 204, name
    assert set(gear.places()) == {"LP-E6 battery"}
    assert client.get("/api/cameras", headers=ASHA).json() == []
    assert client.get("/api/cards-and-drives", headers=ASHA).json() == []
    assert gear("Canon R6", "Camera").status_code == 204

    # A page opened before cannot put anything in the deleted bag.
    answer = client.post(f"/api/equipment/places/{gear.ids()['Canon R6']}/move", json={"inside_id": ids["R6 bag"]}, headers=ASHA)
    assert answer.json()["detail"] == "This bag or drive does not exist"
