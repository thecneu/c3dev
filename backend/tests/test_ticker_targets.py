from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.db import get_connection, init_db
from app.models import ImportedHoldingRow, ImportOwnerRequest, UpsertTickerTargetItemRequest
from app.repositories.imports import save_owner_import
from app.repositories.portfolio import (
    fetch_ticker_targets,
    upsert_ticker_target,
    upsert_ticker_targets_batch,
)


class TickerTargetsTests(unittest.TestCase):
    def test_upsert_and_fetch_ticker_targets(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_import_payload())

                upsert_ticker_target(
                    owner="me",
                    account_type="tax",
                    ticker="RKLB",
                    target_pct_of_account=0.10,
                )
                upsert_ticker_target(
                    owner="me",
                    account_type="trad",
                    ticker="VOO",
                    target_pct_of_account=0.25,
                )

                rows = fetch_ticker_targets("me")

        self.assertEqual(len(rows), 2)
        by_slice = {(row.accountType, row.ticker): row for row in rows}
        self.assertAlmostEqual(by_slice[("tax", "RKLB")].targetPctOfAccount, 0.10)
        self.assertAlmostEqual(by_slice[("trad", "VOO")].targetPctOfAccount, 0.25)

    def test_upsert_ticker_target_requires_held_ticker_in_slice(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_import_payload())

                with self.assertRaisesRegex(ValueError, "is not currently held in Traditional IRA"):
                    upsert_ticker_target(
                        owner="me",
                        account_type="trad",
                        ticker="RKLB",
                        target_pct_of_account=0.10,
                    )

    def test_batch_upsert_targets(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_import_payload())

                rows = upsert_ticker_targets_batch(
                    owner="me",
                    account_type="tax",
                    targets=[
                        UpsertTickerTargetItemRequest(
                            ticker="RKLB",
                            targetPctOfAccount=0.12,
                        ),
                        UpsertTickerTargetItemRequest(
                            ticker="SMH",
                            targetPctOfAccount=0.18,
                        ),
                    ],
                )

                fetched_rows = fetch_ticker_targets("me")

        self.assertEqual(len(rows), 2)
        fetched_by_ticker = {
            (row.accountType, row.ticker): row.targetPctOfAccount for row in fetched_rows
        }
        self.assertAlmostEqual(fetched_by_ticker[("tax", "RKLB")], 0.12)
        self.assertAlmostEqual(fetched_by_ticker[("tax", "SMH")], 0.18)

    def test_ticker_symbol_merge_preserves_ticker_targets(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_import_payload())

                upsert_ticker_target(
                    owner="me",
                    account_type="tax",
                    ticker="RKLB",
                    target_pct_of_account=0.15,
                )

                with get_connection() as connection:
                    source_ticker_id = connection.execute(
                        "SELECT id FROM tickers WHERE symbol = ?",
                        ("RKLB",),
                    ).fetchone()
                    portfolio_id_row = connection.execute(
                        """
                        SELECT p.id
                        FROM portfolios p
                        JOIN owners o ON o.id = p.owner_id
                        WHERE o.name = 'me' AND p.type = 'taxable'
                        """
                    ).fetchone()
                    self.assertIsNotNone(source_ticker_id)
                    self.assertIsNotNone(portfolio_id_row)
                    connection.execute(
                        "INSERT INTO tickers (symbol, type) VALUES (?, ?)",
                        ("NASDAQ:RKLB", "stock"),
                    )
                    duplicate_ticker_id = connection.execute(
                        "SELECT id FROM tickers WHERE symbol = ?",
                        ("NASDAQ:RKLB",),
                    ).fetchone()
                    self.assertIsNotNone(duplicate_ticker_id)
                    connection.execute(
                        """
                        INSERT INTO ticker_targets (
                            portfolio_id, ticker_id, target_pct_of_account, updated_at_iso
                        )
                        VALUES (?, ?, ?, ?)
                        """,
                        (
                            int(portfolio_id_row["id"]),
                            int(duplicate_ticker_id["id"]),
                            0.22,
                            "2026-02-24T00:00:00+00:00",
                        ),
                    )

                init_db()
                targets = fetch_ticker_targets("me")

        self.assertEqual(len(targets), 1)
        self.assertEqual(targets[0].ticker, "RKLB")
        self.assertAlmostEqual(targets[0].targetPctOfAccount, 0.15)

    def _build_import_payload(self) -> ImportOwnerRequest:
        return ImportOwnerRequest(
            owner="me",
            sourceFileName="holdings.csv",
            importedAtIso="2026-02-24T00:00:00Z",
            rows=[
                ImportedHoldingRow(
                    ticker="RKLB",
                    taxShares=100,
                    tradShares=None,
                    rothShares=None,
                    taxCash=None,
                    tradCash=None,
                    rothCash=None,
                ),
                ImportedHoldingRow(
                    ticker="SMH",
                    taxShares=50,
                    tradShares=None,
                    rothShares=None,
                    taxCash=None,
                    tradCash=None,
                    rothCash=None,
                ),
                ImportedHoldingRow(
                    ticker="VOO",
                    taxShares=None,
                    tradShares=30,
                    rothShares=None,
                    taxCash=None,
                    tradCash=None,
                    rothCash=None,
                ),
            ],
        )


if __name__ == "__main__":
    unittest.main()
