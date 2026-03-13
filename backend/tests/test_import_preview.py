from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.db import init_db
from app.models import ImportedHoldingRow, ImportOwnerRequest
from app.repositories.imports import fetch_import_preview, save_owner_import
from app.repositories.portfolio import (
    fetch_ticker_targets,
    upsert_ticker_target,
)


class ImportPreviewTests(unittest.TestCase):
    def test_preview_reports_stale_ticker_targets_for_removed_holdings(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_initial_import_payload())

                upsert_ticker_target(
                    owner="me",
                    account_type="tax",
                    ticker="RKLB",
                    target_pct_of_account=0.15,
                )
                upsert_ticker_target(
                    owner="me",
                    account_type="trad",
                    ticker="VOO",
                    target_pct_of_account=0.25,
                )

                preview = fetch_import_preview(self._build_reimport_payload())

        self.assertEqual(len(preview.staleTickerTargets), 1)
        stale_target = preview.staleTickerTargets[0]
        self.assertEqual(stale_target.accountType, "tax")
        self.assertEqual(stale_target.ticker, "RKLB")
        self.assertAlmostEqual(stale_target.targetPctOfAccount, 0.15)

    def test_reimport_preserves_targets_for_removed_holdings(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_initial_import_payload())

                upsert_ticker_target(
                    owner="me",
                    account_type="tax",
                    ticker="RKLB",
                    target_pct_of_account=0.15,
                )
                upsert_ticker_target(
                    owner="me",
                    account_type="trad",
                    ticker="VOO",
                    target_pct_of_account=0.25,
                )

                save_owner_import(self._build_reimport_payload())
                targets = fetch_ticker_targets("me")

        self.assertEqual(len(targets), 2)
        by_slice = {(target.accountType, target.ticker): target for target in targets}
        self.assertAlmostEqual(by_slice[("tax", "RKLB")].targetPctOfAccount, 0.15)
        self.assertAlmostEqual(by_slice[("trad", "VOO")].targetPctOfAccount, 0.25)

    def test_preview_ignores_targets_that_were_already_stale_before_reimport(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                save_owner_import(self._build_initial_import_payload())

                upsert_ticker_target(
                    owner="me",
                    account_type="tax",
                    ticker="RKLB",
                    target_pct_of_account=0.15,
                )
                upsert_ticker_target(
                    owner="me",
                    account_type="trad",
                    ticker="VOO",
                    target_pct_of_account=0.25,
                )

                save_owner_import(self._build_reimport_payload())
                preview = fetch_import_preview(self._build_followup_preview_payload())

        self.assertEqual(preview.staleTickerTargets, [])

    def _build_initial_import_payload(self) -> ImportOwnerRequest:
        return ImportOwnerRequest(
            owner="me",
            sourceFileName="holdings.csv",
            importedAtIso="2026-03-11T00:00:00Z",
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
                    ticker="VOO",
                    taxShares=None,
                    tradShares=25,
                    rothShares=None,
                    taxCash=None,
                    tradCash=None,
                    rothCash=None,
                ),
            ],
        )

    def _build_reimport_payload(self) -> ImportOwnerRequest:
        return ImportOwnerRequest(
            owner="me",
            sourceFileName="holdings-refresh.csv",
            importedAtIso="2026-03-12T00:00:00Z",
            rows=[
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

    def _build_followup_preview_payload(self) -> ImportOwnerRequest:
        return ImportOwnerRequest(
            owner="me",
            sourceFileName="holdings-followup.csv",
            importedAtIso="2026-03-13T00:00:00Z",
            rows=[
                ImportedHoldingRow(
                    ticker="AAPL",
                    taxShares=10,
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
