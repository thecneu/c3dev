from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.models import PriceItemResponse


class ThemeGroupsApiTests(unittest.TestCase):
    def test_group_create_and_assignment_flow_for_tickers_and_watchlist(self) -> None:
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
                    taxonomy = client.get("/api/ticker-taxonomy")
                    self.assertEqual(taxonomy.status_code, 200)
                    theme = next(
                        theme_item
                        for theme_item in taxonomy.json()["themes"]
                        if theme_item["name"] == "hardware"
                    )

                    create_group = client.post(
                        f"/api/themes/{theme['id']}/groups",
                        json={"name": "Networking"},
                    )
                    self.assertEqual(create_group.status_code, 200)
                    group = create_group.json()
                    self.assertEqual(group["themeId"], theme["id"])
                    self.assertEqual(group["name"], "networking")

                    duplicate_group = client.post(
                        f"/api/themes/{theme['id']}/groups",
                        json={"name": "Networking"},
                    )
                    self.assertEqual(duplicate_group.status_code, 422)

                    system_theme = next(
                        theme_item
                        for theme_item in taxonomy.json()["themes"]
                        if theme_item["name"] == "broad"
                    )
                    system_group = client.post(
                        f"/api/themes/{system_theme['id']}/groups",
                        json={"name": "Anything"},
                    )
                    self.assertEqual(system_group.status_code, 200)
                    self.assertEqual(system_group.json()["themeId"], system_theme["id"])
                    self.assertEqual(system_group.json()["name"], "anything")

                    ticker = next(
                        item["ticker"]
                        for item in taxonomy.json()["tickers"]
                        if item["ticker"] != "CASH"
                    )

                    assign_group = client.put(
                        f"/api/ticker-taxonomy/{ticker}",
                        json={
                            "assetType": "stock",
                            "strategyBucket": "growth",
                            "themeId": theme["id"],
                            "groupId": group["id"],
                        },
                    )
                    self.assertEqual(assign_group.status_code, 200)
                    grouped_ticker = assign_group.json()
                    self.assertEqual(grouped_ticker["themeName"], "hardware")
                    self.assertEqual(grouped_ticker["groupId"], group["id"])
                    self.assertEqual(grouped_ticker["groupName"], "networking")

                    create_other_theme = client.post("/api/themes", json={"name": "Software"})
                    self.assertEqual(create_other_theme.status_code, 200)
                    other_theme = create_other_theme.json()

                    invalid_group = client.put(
                        f"/api/ticker-taxonomy/{ticker}",
                        json={
                            "assetType": "stock",
                            "strategyBucket": "growth",
                            "themeId": other_theme["id"],
                            "groupId": group["id"],
                        },
                    )
                    self.assertEqual(invalid_group.status_code, 422)
                    self.assertEqual(
                        invalid_group.json()["detail"],
                        "Group must belong to the selected theme.",
                    )

                    create_watchlist_item = client.post("/api/watchlist", json={"ticker": "rklb"})
                    self.assertEqual(create_watchlist_item.status_code, 200)
                    item = create_watchlist_item.json()

                    assign_watchlist_group = client.patch(
                        f"/api/watchlist/{item['id']}",
                        json={"themeId": theme["id"], "groupId": group["id"]},
                    )
                    self.assertEqual(assign_watchlist_group.status_code, 200)
                    grouped_item = assign_watchlist_group.json()
                    self.assertEqual(grouped_item["themeName"], "hardware")
                    self.assertEqual(grouped_item["groupName"], "networking")

    def test_group_rename_and_delete_keep_theme_assignments(self) -> None:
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
                    taxonomy = client.get("/api/ticker-taxonomy")
                    self.assertEqual(taxonomy.status_code, 200)
                    theme = next(
                        theme_item
                        for theme_item in taxonomy.json()["themes"]
                        if theme_item["name"] == "hardware"
                    )

                    create_group = client.post(
                        f"/api/themes/{theme['id']}/groups",
                        json={"name": "Networking"},
                    )
                    self.assertEqual(create_group.status_code, 200)
                    group = create_group.json()

                    rename_group = client.patch(
                        f"/api/theme-groups/{group['id']}",
                        json={"name": "Photonics"},
                    )
                    self.assertEqual(rename_group.status_code, 200)
                    renamed_group = rename_group.json()
                    self.assertEqual(renamed_group["id"], group["id"])
                    self.assertEqual(renamed_group["themeId"], theme["id"])
                    self.assertEqual(renamed_group["name"], "photonics")

                    ticker = next(
                        item["ticker"]
                        for item in taxonomy.json()["tickers"]
                        if item["ticker"] != "CASH"
                    )

                    assign_group = client.put(
                        f"/api/ticker-taxonomy/{ticker}",
                        json={
                            "assetType": "stock",
                            "strategyBucket": "growth",
                            "themeId": theme["id"],
                            "groupId": group["id"],
                        },
                    )
                    self.assertEqual(assign_group.status_code, 200)
                    self.assertEqual(assign_group.json()["groupName"], "photonics")

                    create_watchlist_item = client.post("/api/watchlist", json={"ticker": "rklb"})
                    self.assertEqual(create_watchlist_item.status_code, 200)
                    item = create_watchlist_item.json()

                    assign_watchlist_group = client.patch(
                        f"/api/watchlist/{item['id']}",
                        json={"themeId": theme["id"], "groupId": group["id"]},
                    )
                    self.assertEqual(assign_watchlist_group.status_code, 200)
                    self.assertEqual(assign_watchlist_group.json()["groupName"], "photonics")

                    delete_group = client.delete(f"/api/theme-groups/{group['id']}")
                    self.assertEqual(delete_group.status_code, 200)

                    refreshed_taxonomy = client.get("/api/ticker-taxonomy")
                    self.assertEqual(refreshed_taxonomy.status_code, 200)
                    refreshed_ticker = next(
                        item
                        for item in refreshed_taxonomy.json()["tickers"]
                        if item["ticker"] == ticker
                    )
                    self.assertEqual(refreshed_ticker["themeName"], "hardware")
                    self.assertIsNone(refreshed_ticker["groupId"])
                    self.assertIsNone(refreshed_ticker["groupName"])

                    refreshed_watchlist = client.get("/api/watchlist")
                    self.assertEqual(refreshed_watchlist.status_code, 200)
                    refreshed_item = next(
                        watchlist_item
                        for watchlist_item in refreshed_watchlist.json()["items"]
                        if watchlist_item["id"] == item["id"]
                    )
                    self.assertEqual(refreshed_item["themeName"], "hardware")
                    self.assertIsNone(refreshed_item["groupId"])
                    self.assertIsNone(refreshed_item["groupName"])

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
                    price=100.0,
                    dayChangePercent=1.0,
                    asOfIso="2026-03-10T00:00:00+00:00",
                    source="live",
                    error=None,
                )
            )

        return results


if __name__ == "__main__":
    unittest.main()
