from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.db import init_db
from app.repositories.portfolio import fetch_portfolio_targets, upsert_portfolio_target


class PortfolioTargetsTests(unittest.TestCase):
    def test_upsert_and_fetch_targets(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()

                upsert_portfolio_target(
                    owner="me",
                    account_type="tax",
                    cash_target_pct=0.20,
                    core_target_pct=0.50,
                    growth_target_pct=0.30,
                )
                upsert_portfolio_target(
                    owner="wife",
                    account_type="roth",
                    cash_target_pct=0.10,
                    core_target_pct=0.45,
                    growth_target_pct=0.45,
                )

                rows = fetch_portfolio_targets()

        self.assertEqual(len(rows), 2)

        by_slice = {(row.owner, row.accountType): row for row in rows}
        self.assertAlmostEqual(by_slice[("me", "tax")].cashTargetPct, 0.20)
        self.assertAlmostEqual(by_slice[("me", "tax")].coreTargetPct, 0.50)
        self.assertAlmostEqual(by_slice[("me", "tax")].growthTargetPct, 0.30)

        self.assertAlmostEqual(by_slice[("wife", "roth")].cashTargetPct, 0.10)
        self.assertAlmostEqual(by_slice[("wife", "roth")].coreTargetPct, 0.45)
        self.assertAlmostEqual(by_slice[("wife", "roth")].growthTargetPct, 0.45)

    def test_upsert_rejects_targets_that_do_not_sum_to_one(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()

                with self.assertRaises(ValueError):
                    upsert_portfolio_target(
                        owner="me",
                        account_type="trad",
                        cash_target_pct=0.20,
                        core_target_pct=0.40,
                        growth_target_pct=0.20,
                    )

    def test_upsert_overwrites_existing_slice_targets(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()

                upsert_portfolio_target(
                    owner="me",
                    account_type="tax",
                    cash_target_pct=0.20,
                    core_target_pct=0.50,
                    growth_target_pct=0.30,
                )
                upsert_portfolio_target(
                    owner="me",
                    account_type="tax",
                    cash_target_pct=0.05,
                    core_target_pct=0.60,
                    growth_target_pct=0.35,
                )

                rows = fetch_portfolio_targets()

        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual(row.owner, "me")
        self.assertEqual(row.accountType, "tax")
        self.assertAlmostEqual(row.cashTargetPct, 0.05)
        self.assertAlmostEqual(row.coreTargetPct, 0.60)
        self.assertAlmostEqual(row.growthTargetPct, 0.35)


if __name__ == "__main__":
    unittest.main()
