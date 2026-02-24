from __future__ import annotations

import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.db import get_connection, init_db, migrate_ticker_symbols


class TickerSymbolMigrationTests(unittest.TestCase):
    def test_merges_prefixed_and_canonical_tickers(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                with get_connection() as connection:
                    owner_id = self._create_owner(connection)
                    portfolio_id = self._create_portfolio(connection, owner_id)
                    prefixed_ticker_id = self._create_ticker(
                        connection,
                        symbol="NYSEARCA:SOFI",
                        ticker_type="stock",
                        asset_type="etf",
                    )
                    canonical_ticker_id = self._create_ticker(
                        connection,
                        symbol="SOFI",
                        ticker_type="stock",
                        asset_type=None,
                    )

                    connection.execute(
                        """
                        INSERT INTO holdings (
                            portfolio_id,
                            ticker_id,
                            shares,
                            cash_dollar,
                            target_pct_of_node
                        ) VALUES (?, ?, ?, ?, ?)
                        """,
                        (portfolio_id, prefixed_ticker_id, 2.0, None, 0.12),
                    )
                    connection.execute(
                        """
                        INSERT INTO holdings (
                            portfolio_id,
                            ticker_id,
                            shares,
                            cash_dollar,
                            target_pct_of_node
                        ) VALUES (?, ?, ?, ?, ?)
                        """,
                        (portfolio_id, canonical_ticker_id, 3.0, None, None),
                    )

                    migrate_ticker_symbols(connection)

                    ticker_rows = connection.execute(
                        "SELECT id, symbol, asset_type FROM tickers ORDER BY id ASC"
                    ).fetchall()
                    self.assertEqual(len(ticker_rows), 1)
                    self.assertEqual(str(ticker_rows[0]["symbol"]), "SOFI")
                    self.assertEqual(str(ticker_rows[0]["asset_type"]), "etf")

                    holdings_rows = connection.execute(
                        "SELECT ticker_id, shares, target_pct_of_node FROM holdings"
                    ).fetchall()
                    self.assertEqual(len(holdings_rows), 1)
                    self.assertEqual(int(holdings_rows[0]["ticker_id"]), int(ticker_rows[0]["id"]))
                    self.assertEqual(float(holdings_rows[0]["shares"]), 5.0)
                    self.assertEqual(float(holdings_rows[0]["target_pct_of_node"]), 0.12)

    def test_normalizes_single_prefixed_symbol_when_no_canonical_exists(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                with get_connection() as connection:
                    self._create_ticker(
                        connection,
                        symbol="NASDAQ:TSLA",
                        ticker_type="stock",
                        asset_type="stock",
                    )

                    migrate_ticker_symbols(connection)

                    rows = connection.execute("SELECT symbol FROM tickers").fetchall()
                    self.assertEqual(len(rows), 1)
                    self.assertEqual(str(rows[0]["symbol"]), "TSLA")

    def _create_owner(self, connection: sqlite3.Connection) -> int:
        connection.execute("INSERT INTO owners (name) VALUES ('me')")
        row = connection.execute("SELECT id FROM owners WHERE name = 'me'").fetchone()
        if row is None:
            raise RuntimeError("owner row missing")
        return int(row["id"])

    def _create_portfolio(self, connection: sqlite3.Connection, owner_id: int) -> int:
        connection.execute(
            """
            INSERT INTO portfolios (owner_id, name, type)
            VALUES (?, 'Taxable', 'taxable')
            """,
            (owner_id,),
        )
        row = connection.execute(
            "SELECT id FROM portfolios WHERE owner_id = ? AND type = 'taxable'",
            (owner_id,),
        ).fetchone()
        if row is None:
            raise RuntimeError("portfolio row missing")
        return int(row["id"])

    def _create_ticker(
        self,
        connection: sqlite3.Connection,
        *,
        symbol: str,
        ticker_type: str,
        asset_type: str | None,
    ) -> int:
        connection.execute(
            """
            INSERT INTO tickers (symbol, type, asset_type)
            VALUES (?, ?, ?)
            """,
            (symbol, ticker_type, asset_type),
        )
        row = connection.execute(
            "SELECT id FROM tickers WHERE symbol = ?",
            (symbol,),
        ).fetchone()
        if row is None:
            raise RuntimeError("ticker row missing")
        return int(row["id"])


if __name__ == "__main__":
    unittest.main()
