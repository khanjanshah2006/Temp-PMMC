"""The connection to the Supabase database."""
from psycopg_pool import ConnectionPool

from app.core import config

pool = ConnectionPool(
    config.DATABASE_URL,
    kwargs={
        # Separate from the address, so any character works in the password.
        "password": config.DATABASE_PASSWORD,
        "connect_timeout": 5,
        # Supabase's shared connections cannot keep prepared queries.
        "prepare_threshold": None,
    },
    min_size=0,
    max_size=5,
    timeout=8,
    # Stop retrying quickly: Supabase can block an address after repeated wrong passwords.
    reconnect_timeout=1,
    check=ConnectionPool.check_connection,
    open=False,
)
