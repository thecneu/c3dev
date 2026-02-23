from __future__ import annotations

import json
import tempfile
import unittest
from datetime import UTC, datetime
from pathlib import Path
from unittest.mock import patch

from app.models import ImportedHoldingRow, ImportOwnerRequest
from app.repository import PortfolioHolding, _build_positions, _normalize_ticker_symbol
from app.seed import save_owner_seed


class NormalizeTickerSymbolTests(unittest.TestCase):
    def test_strips_bats_prefix_case_insensitive(self) -> None:
        self.assertEqual(_normalize_ticker_symbol("bats:sofi"), "SOFI")
        self.assertEqual(_normalize_ticker_symbol("BATS:VTI"), "VTI")

    def test_keeps_non_prefixed_symbols(self) -> None:
        self.assertEqual(_normalize_ticker_symbol("aapl"), "AAPL")


class SeedNormalizationTests(unittest.TestCase):
    def test_save_owner_seed_writes_normalized_ticker(self) -> None:
        payload = ImportOwnerRequest(
            owner="me",
            sourceFileName="holdings.csv",
            importedAtIso=datetime.now(tz=UTC),
            rows=[
                ImportedHoldingRow(
                    ticker="bats:sofi",
                    taxShares=1,
                    tradShares=None,
                    rothShares=None,
                    taxCash=None,
                    tradCash=None,
                    rothCash=None,
                )
            ],
        )

        with tempfile.TemporaryDirectory() as temp_dir:
            seed_path = Path(temp_dir) / "latest-imports.json"
            with patch("app.seed.SEED_PATH", seed_path):
                save_owner_seed(payload)
                data = json.loads(seed_path.read_text(encoding="utf-8"))

        rows = data["owners"]["me"]["rows"]
        self.assertEqual(rows[0]["ticker"], "SOFI")


class PortfolioViewNormalizationTests(unittest.TestCase):
    def test_build_positions_returns_normalized_ticker_symbol(self) -> None:
        positions = _build_positions(
            owner="me",
            account="tax",
            holdings=[
                PortfolioHolding(
                    ticker="BATS:SOFI",
                    ticker_type="stock",
                    shares=10,
                    cash_dollar=None,
                )
            ],
        )

        self.assertEqual(len(positions), 1)
        self.assertEqual(positions[0].ticker, "SOFI")


if __name__ == "__main__":
    unittest.main()
