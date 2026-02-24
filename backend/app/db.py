from __future__ import annotations

import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "c3.sqlite3"
SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON;")
    return connection


def init_db() -> None:
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    with get_connection() as connection:
        connection.executescript(schema_sql)
        migrate_categories_table(connection)
        migrate_tickers_table(connection)
        migrate_holdings_table(connection)


def migrate_categories_table(connection: sqlite3.Connection) -> None:
    columns = connection.execute("PRAGMA table_info(categories)").fetchall()
    column_names = {str(column["name"]) for column in columns}
    if "is_system" not in column_names:
        connection.execute(
            """
            ALTER TABLE categories
            ADD COLUMN is_system INTEGER NOT NULL DEFAULT 0 CHECK(is_system IN (0, 1))
            """
        )


def migrate_tickers_table(connection: sqlite3.Connection) -> None:
    columns = connection.execute("PRAGMA table_info(tickers)").fetchall()
    column_names = {str(column["name"]) for column in columns}
    if "asset_type" not in column_names:
        connection.execute(
            "ALTER TABLE tickers ADD COLUMN asset_type TEXT CHECK(asset_type IN ('stock', 'etf'))"
        )


def migrate_holdings_table(connection: sqlite3.Connection) -> None:
    columns = connection.execute("PRAGMA table_info(holdings)").fetchall()
    column_names = {str(column["name"]) for column in columns}
    if "reported_value" not in column_names and "cash_dollar" in column_names:
        return

    connection.execute("DROP TABLE IF EXISTS holdings")
    connection.execute(
        """
        CREATE TABLE holdings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            portfolio_id INTEGER NOT NULL REFERENCES portfolios(id),
            ticker_id INTEGER NOT NULL REFERENCES tickers(id),
            shares REAL NOT NULL DEFAULT 0,
            cash_dollar REAL,
            target_pct_of_node REAL,
            UNIQUE(portfolio_id, ticker_id)
        )
        """
    )
