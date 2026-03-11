from __future__ import annotations

import sqlite3
from pathlib import Path

from .ticker_symbol import normalize_ticker_symbol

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
        migrate_theme_groups_table(connection)
        migrate_tickers_table(connection)
        migrate_holdings_table(connection)
        migrate_ticker_targets_table(connection)
        migrate_watchlist_tables(connection)
        migrate_ticker_symbols(connection)
        migrate_default_growth_bucket(connection)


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


def migrate_theme_groups_table(connection: sqlite3.Connection) -> None:
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS theme_groups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            theme_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            UNIQUE(theme_id, name)
        )
        """
    )


def migrate_tickers_table(connection: sqlite3.Connection) -> None:
    columns = connection.execute("PRAGMA table_info(tickers)").fetchall()
    column_names = {str(column["name"]) for column in columns}
    if "asset_type" not in column_names:
        connection.execute(
            "ALTER TABLE tickers ADD COLUMN asset_type TEXT CHECK(asset_type IN ('stock', 'etf'))"
        )
    if "group_id" not in column_names:
        connection.execute(
            """
            ALTER TABLE tickers
            ADD COLUMN group_id INTEGER REFERENCES theme_groups(id) ON DELETE SET NULL
            """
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


def migrate_ticker_targets_table(connection: sqlite3.Connection) -> None:
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS ticker_targets (
            portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
            ticker_id INTEGER NOT NULL REFERENCES tickers(id) ON DELETE CASCADE,
            target_pct_of_account REAL NOT NULL CHECK(
                target_pct_of_account >= 0 AND target_pct_of_account <= 1
            ),
            updated_at_iso TEXT NOT NULL,
            PRIMARY KEY (portfolio_id, ticker_id)
        )
        """
    )


def migrate_watchlist_tables(connection: sqlite3.Connection) -> None:
    columns = connection.execute("PRAGMA table_info(watchlist_items)").fetchall()
    column_names = {str(column["name"]) for column in columns}
    expected_columns = {"id", "ticker", "theme_id", "group_id", "created_at_iso", "updated_at_iso"}
    has_legacy_columns = {"name", "watchlist_type", "category_id"} & column_names

    if not columns:
        connection.execute(
            """
            CREATE TABLE watchlist_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL,
                theme_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
                group_id INTEGER REFERENCES theme_groups(id) ON DELETE SET NULL,
                created_at_iso TEXT NOT NULL,
                updated_at_iso TEXT NOT NULL
            )
            """
        )
    elif has_legacy_columns or expected_columns - column_names:
        connection.execute("ALTER TABLE watchlist_items RENAME TO watchlist_items_legacy")
        connection.execute(
            """
            CREATE TABLE watchlist_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL,
                theme_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
                group_id INTEGER REFERENCES theme_groups(id) ON DELETE SET NULL,
                created_at_iso TEXT NOT NULL,
                updated_at_iso TEXT NOT NULL
            )
            """
        )

        if "category_id" in column_names:
            connection.execute(
                """
                INSERT INTO watchlist_items (
                    id,
                    ticker,
                    theme_id,
                    group_id,
                    created_at_iso,
                    updated_at_iso
                )
                SELECT
                    legacy.id,
                    legacy.ticker,
                    (
                        SELECT categories.id
                        FROM watchlist_categories
                        JOIN categories
                            ON categories.level = 'theme'
                           AND categories.name = watchlist_categories.name
                        WHERE watchlist_categories.id = legacy.category_id
                    ) AS theme_id,
                    NULL AS group_id,
                    legacy.created_at_iso,
                    legacy.updated_at_iso
                FROM watchlist_items_legacy AS legacy
                """
            )
        else:
            connection.execute(
                """
                INSERT INTO watchlist_items (
                    id,
                    ticker,
                    theme_id,
                    group_id,
                    created_at_iso,
                    updated_at_iso
                )
                SELECT
                    id,
                    ticker,
                    theme_id,
                    NULL AS group_id,
                    created_at_iso,
                    updated_at_iso
                FROM watchlist_items_legacy
                """
            )
        connection.execute("DROP TABLE watchlist_items_legacy")

    connection.execute("DROP TABLE IF EXISTS watchlist_categories")


def migrate_ticker_symbols(connection: sqlite3.Connection) -> None:
    rows = connection.execute("SELECT id, symbol FROM tickers ORDER BY id ASC").fetchall()
    for row in rows:
        ticker_id = int(row["id"])
        current_symbol = str(row["symbol"])
        normalized_symbol = normalize_ticker_symbol(current_symbol)
        if not normalized_symbol or normalized_symbol == current_symbol:
            continue

        existing = connection.execute(
            "SELECT id FROM tickers WHERE symbol = ?",
            (normalized_symbol,),
        ).fetchone()
        if existing is None:
            connection.execute(
                "UPDATE tickers SET symbol = ? WHERE id = ?",
                (normalized_symbol, ticker_id),
            )
            continue

        existing_id = int(existing["id"])
        if existing_id == ticker_id:
            continue
        _merge_ticker_rows(
            connection,
            source_ticker_id=ticker_id,
            target_ticker_id=existing_id,
        )


def _merge_ticker_rows(
    connection: sqlite3.Connection,
    *,
    source_ticker_id: int,
    target_ticker_id: int,
) -> None:
    connection.execute(
        """
        UPDATE tickers
        SET
            asset_type = COALESCE(asset_type, (SELECT asset_type FROM tickers WHERE id = ?)),
            bucket_id = COALESCE(bucket_id, (SELECT bucket_id FROM tickers WHERE id = ?)),
            theme_id = COALESCE(theme_id, (SELECT theme_id FROM tickers WHERE id = ?))
        WHERE id = ?
        """,
        (source_ticker_id, source_ticker_id, source_ticker_id, target_ticker_id),
    )

    source_holdings = connection.execute(
        """
        SELECT id, portfolio_id, shares, cash_dollar, target_pct_of_node
        FROM holdings
        WHERE ticker_id = ?
        """,
        (source_ticker_id,),
    ).fetchall()

    for source in source_holdings:
        source_holding_id = int(source["id"])
        portfolio_id = int(source["portfolio_id"])
        source_shares = float(source["shares"])
        source_cash = float(source["cash_dollar"]) if source["cash_dollar"] is not None else None
        source_target_pct = (
            float(source["target_pct_of_node"])
            if source["target_pct_of_node"] is not None
            else None
        )

        target = connection.execute(
            """
            SELECT id, shares, cash_dollar, target_pct_of_node
            FROM holdings
            WHERE portfolio_id = ? AND ticker_id = ?
            """,
            (portfolio_id, target_ticker_id),
        ).fetchone()
        if target is None:
            connection.execute(
                "UPDATE holdings SET ticker_id = ? WHERE id = ?",
                (target_ticker_id, source_holding_id),
            )
            continue

        target_shares = float(target["shares"])
        target_cash = float(target["cash_dollar"]) if target["cash_dollar"] is not None else None
        target_target_pct = (
            float(target["target_pct_of_node"])
            if target["target_pct_of_node"] is not None
            else None
        )

        merged_cash = None
        if target_cash is not None or source_cash is not None:
            merged_cash = (target_cash or 0.0) + (source_cash or 0.0)

        merged_target_pct = target_target_pct
        if merged_target_pct is None:
            merged_target_pct = source_target_pct

        connection.execute(
            """
            UPDATE holdings
            SET shares = ?, cash_dollar = ?, target_pct_of_node = ?
            WHERE id = ?
            """,
            (
                target_shares + source_shares,
                merged_cash,
                merged_target_pct,
                int(target["id"]),
            ),
        )
        connection.execute("DELETE FROM holdings WHERE id = ?", (source_holding_id,))

    source_targets = connection.execute(
        """
        SELECT portfolio_id, target_pct_of_account, updated_at_iso
        FROM ticker_targets
        WHERE ticker_id = ?
        """,
        (source_ticker_id,),
    ).fetchall()

    for source_target in source_targets:
        portfolio_id = int(source_target["portfolio_id"])
        existing_target = connection.execute(
            """
            SELECT 1
            FROM ticker_targets
            WHERE portfolio_id = ? AND ticker_id = ?
            """,
            (portfolio_id, target_ticker_id),
        ).fetchone()
        if existing_target is not None:
            continue

        connection.execute(
            """
            UPDATE ticker_targets
            SET ticker_id = ?
            WHERE portfolio_id = ? AND ticker_id = ?
            """,
            (target_ticker_id, portfolio_id, source_ticker_id),
        )

    connection.execute("DELETE FROM tickers WHERE id = ?", (source_ticker_id,))


def migrate_default_growth_bucket(connection: sqlite3.Connection) -> None:
    growth_bucket_id = _ensure_growth_bucket(connection)
    connection.execute(
        """
        UPDATE tickers
        SET bucket_id = ?
        WHERE
            bucket_id IS NULL
            AND asset_type IS NOT NULL
            AND type != 'cash'
            AND symbol != 'CASH'
        """,
        (growth_bucket_id,),
    )


def _ensure_growth_bucket(connection: sqlite3.Connection) -> int:
    connection.execute(
        """
        INSERT INTO categories (name, level, parent_id, is_system)
        VALUES ('growth', 'bucket', NULL, 0)
        ON CONFLICT(name) DO UPDATE SET
            level = excluded.level,
            parent_id = excluded.parent_id
        """,
    )
    row = connection.execute(
        """
        SELECT id
        FROM categories
        WHERE name = 'growth' AND level = 'bucket'
        """,
    ).fetchone()
    if row is None:
        raise RuntimeError("Expected 'growth' bucket category to exist.")
    return int(row["id"])
