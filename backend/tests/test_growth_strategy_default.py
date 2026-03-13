from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.db import get_connection, init_db, migrate_default_growth_bucket
from app.models import UpdateTickerTaxonomyRequest
from app.repositories.taxonomy import ensure_taxonomy_seeds, save_ticker_taxonomy


class GrowthBucketMigrationTests(unittest.TestCase):
    def test_assigns_growth_bucket_to_unclassified_strategies_with_asset_type(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                with get_connection() as connection:
                    core_bucket_id = self._ensure_bucket(connection, "core")
                    connection.execute(
                        """
                        INSERT INTO tickers (symbol, type, asset_type, bucket_id)
                        VALUES
                            ('AAPL', 'stock', 'stock', NULL),
                            ('VTI', 'stock', 'etf', NULL),
                            ('SPY', 'stock', 'etf', ?),
                            ('ZZZ', 'stock', NULL, NULL),
                            ('CASH', 'cash', NULL, NULL)
                        """,
                        (core_bucket_id,),
                    )

                    migrate_default_growth_bucket(connection)

                    rows = connection.execute(
                        """
                        SELECT t.symbol, b.name AS bucket_name
                        FROM tickers t
                        LEFT JOIN categories b ON b.id = t.bucket_id
                        ORDER BY t.symbol ASC
                        """
                    ).fetchall()

        bucket_by_symbol = {
            str(row["symbol"]): str(row["bucket_name"]) if row["bucket_name"] is not None else None
            for row in rows
        }
        self.assertEqual(bucket_by_symbol["AAPL"], "growth")
        self.assertEqual(bucket_by_symbol["VTI"], "growth")
        self.assertEqual(bucket_by_symbol["SPY"], "core")
        self.assertIsNone(bucket_by_symbol["ZZZ"])
        self.assertIsNone(bucket_by_symbol["CASH"])

    def _ensure_bucket(self, connection, name: str) -> int:
        connection.execute(
            """
            INSERT INTO categories (name, level, parent_id, is_system)
            VALUES (?, 'bucket', NULL, 0)
            ON CONFLICT(name) DO UPDATE SET level = excluded.level
            """,
            (name,),
        )
        row = connection.execute(
            "SELECT id FROM categories WHERE name = ? AND level = 'bucket'",
            (name,),
        ).fetchone()
        if row is None:
            raise RuntimeError(f"Bucket '{name}' not found.")
        return int(row["id"])


class SaveTickerTaxonomyDefaultsTests(unittest.TestCase):
    def test_save_ticker_taxonomy_defaults_missing_strategy_to_growth(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with patch("app.db.DB_PATH", db_path):
                init_db()
                ensure_taxonomy_seeds()
                with get_connection() as connection:
                    connection.execute(
                        """
                        INSERT INTO tickers (symbol, type, asset_type, bucket_id, theme_id)
                        VALUES ('RKLB', 'stock', 'stock', NULL, NULL)
                        """
                    )

                result = save_ticker_taxonomy(
                    "RKLB",
                    UpdateTickerTaxonomyRequest(
                        assetType="stock",
                        strategyBucket=None,
                        themeId=None,
                    ),
                )

        self.assertEqual(result.strategyBucket, "growth")


if __name__ == "__main__":
    unittest.main()
