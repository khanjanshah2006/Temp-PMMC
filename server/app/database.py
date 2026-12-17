"""The connection to the Supabase database. The address and password come from server/.env."""
import os

import psycopg
from psycopg_pool import ConnectionPool


def make_pool(url: str, password: str) -> ConnectionPool:
    return ConnectionPool(
        url,
        kwargs={
            # Separate from the address, so any character works in the password.
            "password": password,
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


url = os.getenv("DATABASE_URL", "").strip()
password = os.getenv("DATABASE_PASSWORD", "").strip()
pool = make_pool(url, password) if url and password else None


def is_connected() -> bool:
    if pool is None:
        return False
    try:
        with pool.connection() as connection:
            connection.execute("select 1")
        return True
    except psycopg.Error:
        return False
