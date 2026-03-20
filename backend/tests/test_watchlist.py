from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.models import PriceItemResponse


class WatchlistApiTests(unittest.TestCase):
    def test_ticker_only_watchlist_crud_and_theme_assignment(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "test.sqlite3"
            with (
                patch("app.db.DB_PATH", db_path),
                patch(
                    "app.main.price_service.get_prices",
                    new_callable=AsyncMock,
                ) as mock_get_prices,
            ):
                mock_get_prices.side_effect = self._mock_prices

                with TestClient(app) as client:
                    create_theme = client.post("/api/themes", json={"name": "Aerospace"})
                    self.assertEqual(create_theme.status_code, 200)
                    theme = create_theme.json()
                    self.assertEqual(theme["name"], "aerospace")

                    create_item = client.post("/api/watchlist", json={"ticker": "rklb"})
                    self.assertEqual(create_item.status_code, 200)
                    item = create_item.json()
                    self.assertEqual(item["ticker"], "RKLB")
                    self.assertIsNone(item["themeId"])
                    self.assertIsNone(item["themeName"])

                    invalid_item = client.post("/api/watchlist", json={"ticker": "doesnotexist"})
                    self.assertEqual(invalid_item.status_code, 422)
                    self.assertEqual(
                        invalid_item.json()["detail"],
                        "Ticker 'DOESNOTEXIST' could not be validated.",
                    )

                    assign_theme = client.patch(
                        f"/api/watchlist/{item['id']}",
                        json={"themeId": theme["id"]},
                    )
                    self.assertEqual(assign_theme.status_code, 200)
                    themed_item = assign_theme.json()
                    self.assertEqual(themed_item["themeId"], theme["id"])
                    self.assertEqual(themed_item["themeName"], "aerospace")

                    list_items = client.get("/api/watchlist")
                    self.assertEqual(list_items.status_code, 200)
                    listed_item = list_items.json()["items"][0]
                    self.assertEqual(listed_item["ticker"], "RKLB")
                    self.assertEqual(listed_item["themeName"], "aerospace")

                    clear_theme = client.patch(
                        f"/api/watchlist/{item['id']}",
                        json={"themeId": None},
                    )
                    self.assertEqual(clear_theme.status_code, 200)
                    cleared_item = clear_theme.json()
                    self.assertIsNone(cleared_item["themeId"])
                    self.assertIsNone(cleared_item["themeName"])

                    delete_item = client.delete(f"/api/watchlist/{item['id']}")
                    self.assertEqual(delete_item.status_code, 200)

                    empty_list = client.get("/api/watchlist")
                    self.assertEqual(empty_list.status_code, 200)
                    self.assertEqual(empty_list.json()["items"], [])

    async def _mock_prices(self, symbols: list[str]) -> list[PriceItemResponse]:
        results: list[PriceItemResponse] = []
        for symbol in symbols:
            normalized = symbol.strip().upper()
            if normalized == "RKLB":
                results.append(
                    PriceItemResponse(
                        symbol="RKLB",
                        price=19.42,
                        dayChangePercent=3.5,
                        asOfIso="2026-03-10T00:00:00+00:00",
                        source="live",
                        error=None,
                    )
                )
                continue

            results.append(
                PriceItemResponse(
                    symbol=normalized,
                    price=None,
                    dayChangePercent=None,
                    asOfIso=None,
                    source="error",
                    error="Symbol not supported.",
                )
            )

        return results


if __name__ == "__main__":
    unittest.main()
