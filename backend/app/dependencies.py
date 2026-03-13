from __future__ import annotations

from .prices import FinnhubPriceService

price_service = FinnhubPriceService(ttl_seconds=120)
