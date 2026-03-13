from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.models import PriceItemResponse


class ApiContractTests(unittest.TestCase):
    def test_watchlist_create_rejects_unknown_fields(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with (
                patch("app.db.DB_PATH", db_path),
                patch(
                    "app.main.price_service.get_prices",
                    new_callable=AsyncMock,
                ) as mock_get_prices,
            ):
                mock_get_prices.return_value = [
                    PriceItemResponse(
                        symbol="RKLB",
                        price=19.42,
                        dayChangePercent=3.5,
                        asOfIso="2026-03-10T00:00:00+00:00",
                        source="live",
                        error=None,
                    )
                ]

                with TestClient(app) as client:
                    response = client.post(
                        "/api/watchlist",
                        json={"ticker": "rklb", "unexpected": True},
                    )

        self.assertEqual(response.status_code, 422)

    def test_prices_endpoint_rejects_requests_over_symbol_limit(self) -> None:
        symbols = ",".join(f"TICK{i}" for i in range(51))

        with TestClient(app) as client:
            response = client.get(f"/api/prices?symbols={symbols}")

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
