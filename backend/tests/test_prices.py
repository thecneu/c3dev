from __future__ import annotations

import unittest

from app.models import PriceItemResponse
from app.prices import FinnhubPriceService, _parse_day_change_percent


class ParseDayChangePercentTests(unittest.TestCase):
    def test_prefers_dp_field(self) -> None:
        value = _parse_day_change_percent({"dp": 1.75, "c": 120, "pc": 118})
        self.assertEqual(value, 1.75)

    def test_falls_back_to_current_vs_previous_close(self) -> None:
        value = _parse_day_change_percent({"dp": None, "c": 110, "pc": 100})
        self.assertEqual(value, 10.0)

    def test_returns_none_for_invalid_payload(self) -> None:
        value = _parse_day_change_percent({"dp": "bad", "c": 110, "pc": 0})
        self.assertIsNone(value)


class StaleFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_returns_stale_cached_day_change_when_live_fetch_fails(self) -> None:
        service = FinnhubPriceService(ttl_seconds=0)
        await service._set_cached("AAPL", 123.45, "2026-02-23T00:00:00+00:00", 2.25)

        async def failing_fetch(_symbol: str, _api_key: str | None) -> PriceItemResponse:
            return PriceItemResponse(
                symbol="AAPL",
                price=None,
                asOfIso=None,
                source="error",
                error="boom",
            )

        service._fetch_live_price = failing_fetch  # type: ignore[method-assign]
        try:
            item = await service._get_price_with_fallback("AAPL", "token")
        finally:
            await service.aclose()

        self.assertEqual(item.source, "stale")
        self.assertEqual(item.price, 123.45)
        self.assertEqual(item.dayChangePercent, 2.25)


if __name__ == "__main__":
    unittest.main()
