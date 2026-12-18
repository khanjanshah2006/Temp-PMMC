"""Every record as an Excel file, one sheet per table, so the club keeps its own copy."""
from datetime import datetime
from io import BytesIO
from zoneinfo import ZoneInfo

from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE

from app.core import database

INDIA = ZoneInfo("Asia/Kolkata")


def make_backup() -> bytes:
    """Deleted items are included, with the time they were deleted, while they can still be restored."""
    book = Workbook(write_only=True)
    with database.pool.connection() as connection, connection.transaction():
        # One moment for all tables, so a change while this runs never shows half done.
        connection.execute("set transaction isolation level repeatable read, read only")
        tables = connection.execute("select tablename from pg_tables where schemaname = 'team' order by tablename")
        for table, in tables.fetchall():
            rows = connection.execute(f"select * from team.{table} order by 1")
            sheet = book.create_sheet(table)
            sheet.append([column.name for column in rows.description])
            for row in rows:
                sheet.append([cell(sheet, value) for value in row])
    file = BytesIO()
    book.save(file)
    return file.getvalue()


def cell(sheet, value) -> WriteOnlyCell:
    if isinstance(value, datetime):
        value = value.astimezone(INDIA).replace(tzinfo=None)  # Excel has no time zones: times are India's
    if isinstance(value, str):
        value = ILLEGAL_CHARACTERS_RE.sub("", value)  # Excel cannot hold some control characters
    written = WriteOnlyCell(sheet, value)
    if isinstance(value, str):
        written.data_type = "s"  # text such as "=SUM(...)" in a name stays text, never a formula
    return written


def file_name() -> str:
    return f"PMMC backup {datetime.now(INDIA).date().isoformat()}.xlsx"
