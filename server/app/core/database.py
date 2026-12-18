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
        # Each trip to the database takes ~20 ms. Reading in a transaction adds two more (begin, commit),
        # so only saving() and the few other writers open one.
        "autocommit": True,
    },
    min_size=1,  # one connection stays open, so no request waits ~1 second to connect
    max_size=5,
    timeout=8,
    # Stop retrying quickly: Supabase can block an address after repeated wrong passwords.
    reconnect_timeout=1,
    check=ConnectionPool.check_connection,
    open=False,
)
