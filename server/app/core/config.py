"""Every setting the server needs, from server/.env."""
import os

NAMES = ("DATABASE_URL", "DATABASE_PASSWORD", "SUPABASE_URL", "PMMC_EMAIL")

values = {name: os.getenv(name, "").strip() for name in NAMES}
if missing := [name for name in NAMES if not values[name]]:
    raise SystemExit("Missing in server/.env: " + ", ".join(missing))

DATABASE_URL = values["DATABASE_URL"]
DATABASE_PASSWORD = values["DATABASE_PASSWORD"]
SUPABASE_URL = values["SUPABASE_URL"].rstrip("/")
PMMC_EMAIL = values["PMMC_EMAIL"].lower()
