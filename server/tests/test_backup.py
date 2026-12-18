from io import BytesIO

from openpyxl import load_workbook

from tests.conftest import login
from tests.test_coverage import PMMC, add


def test_backup_has_every_table(client, db):
    db.execute("insert into team.members (name, email, left_at) values ('=2+2', 'old@example.com', now())")
    db.execute("insert into team.members (name, email) values ('Asha\x0bK', 'asha@example.com')")
    event = add(client, "Battle of Bands").json()["id"]
    client.delete(f"/api/events/{event}", headers=PMMC)

    answer = client.get("/api/backup", headers=PMMC)
    assert answer.headers["content-disposition"].startswith('attachment; filename="PMMC backup 20')
    book = load_workbook(BytesIO(answer.content))
    assert book.sheetnames == [
        "equipment", "equipment_places", "event_cards", "event_coverage", "event_drives",
        "events", "folders", "members", "migrations", "parts",
    ]

    header, old, asha = book["members"].values
    assert asha[1] == "AshaK"  # a character Excel cannot hold is left out
    member = dict(zip(header, old))
    assert member["name"] == "=2+2" and book["members"]["B2"].data_type == "s"  # text, never run as a formula
    assert member["left_at"] is not None and member["created_at"].tzinfo is None  # times in India's time
    assert book["members"]["A2"].value > 0  # numbers are kept
    [header, row] = book["events"].values
    assert dict(zip(header, row))["deleted_at"] is not None  # deleted items are in it too

    assert client.get("/api/backup", headers=login("asha@example.com")).status_code == 403
