from __future__ import annotations

import asyncio
import math
import os
import time
from datetime import UTC, datetime
from typing import TypedDict

import httpx

from .models import PriceItemResponse


class CacheEntry(TypedDict):
    price: float
    day_change_percent: float | None
    as_of_iso: str
    fetched_at_epoch: float


class FinnhubPriceService:
    def __init__(self, ttl_seconds: int = 120) -> None:
        self._ttl_seconds = ttl_seconds
        self._cache: dict[str, CacheEntry] = {}
        self._timeout = httpx.Timeout(connect=2.0, read=10.0, write=5.0, pool=5.0)
        self._timeout_retries = 1
        self._client = httpx.AsyncClient(timeout=self._timeout)
        self._request_semaphore = asyncio.Semaphore(6)
        self._cache_lock = asyncio.Lock()

    async def aclose(self) -> None:
        await self._client.aclose()

    async def get_prices(self, symbols: list[str]) -> list[PriceItemResponse]:
        unique_symbols = _normalize_symbols(symbols)
        if not unique_symbols:
            return []

        api_key = os.getenv("FINNHUB_API_KEY")
        tasks = [self._get_price_with_fallback(symbol, api_key) for symbol in unique_symbols]
        return list(await asyncio.gather(*tasks))

    async def _get_price_with_fallback(self, symbol: str, api_key: str | None) -> PriceItemResponse:
        cached = await self._get_cached(symbol)
        if cached and _is_fresh(cached["fetched_at_epoch"], self._ttl_seconds):
            return PriceItemResponse(
                symbol=symbol,
                price=cached["price"],
                dayChangePercent=cached["day_change_percent"],
                asOfIso=cached["as_of_iso"],
                source="live",
                error=None,
            )

        live_result = await self._fetch_live_price(symbol, api_key)
        if live_result.price is not None and live_result.asOfIso is not None:
            await self._set_cached(
                symbol,
                live_result.price,
                live_result.asOfIso,
                live_result.dayChangePercent,
            )
            return live_result

        if cached:
            return PriceItemResponse(
                symbol=symbol,
                price=cached["price"],
                dayChangePercent=cached["day_change_percent"],
                asOfIso=cached["as_of_iso"],
                source="stale",
                error=live_result.error,
            )

        return live_result

    async def _get_cached(self, symbol: str) -> CacheEntry | None:
        async with self._cache_lock:
            return self._cache.get(symbol)

    async def _set_cached(
        self,
        symbol: str,
        price: float,
        as_of_iso: str,
        day_change_percent: float | None,
    ) -> None:
        async with self._cache_lock:
            self._cache[symbol] = {
                "price": price,
                "day_change_percent": day_change_percent,
                "as_of_iso": as_of_iso,
                "fetched_at_epoch": time.time(),
            }

    async def _fetch_live_price(self, symbol: str, api_key: str | None) -> PriceItemResponse:
        if not api_key:
            return PriceItemResponse(
                symbol=symbol,
                price=None,
                asOfIso=None,
                source="error",
                error="FINNHUB_API_KEY is not set.",
            )

        payload: dict[str, object] | None = None
        attempts = self._timeout_retries + 1
        for attempt in range(attempts):
            try:
                async with self._request_semaphore:
                    response = await self._client.get(
                        "https://finnhub.io/api/v1/quote",
                        params={"symbol": symbol, "token": api_key},
                    )
                response.raise_for_status()

                try:
                    raw_payload = response.json()
                except ValueError:
                    return PriceItemResponse(
                        symbol=symbol,
                        price=None,
                        asOfIso=None,
                        source="error",
                        error="Invalid JSON response from Finnhub.",
                    )

                if not isinstance(raw_payload, dict):
                    return PriceItemResponse(
                        symbol=symbol,
                        price=None,
                        asOfIso=None,
                        source="error",
                        error="Unexpected non-object response from Finnhub.",
                    )

                payload = raw_payload
                break
            except httpx.TimeoutException:
                if attempt < attempts - 1:
                    continue
                return PriceItemResponse(
                    symbol=symbol,
                    price=None,
                    asOfIso=None,
                    source="error",
                    error="Finnhub request timed out.",
                )
            except httpx.HTTPStatusError as exc:
                return PriceItemResponse(
                    symbol=symbol,
                    price=None,
                    asOfIso=None,
                    source="error",
                    error=f"Finnhub HTTP {exc.response.status_code}.",
                )
            except httpx.RequestError:
                return PriceItemResponse(
                    symbol=symbol,
                    price=None,
                    asOfIso=None,
                    source="error",
                    error="Finnhub request failed.",
                )

        if payload is None:
            return PriceItemResponse(
                symbol=symbol,
                price=None,
                asOfIso=None,
                source="error",
                error="Finnhub response was empty.",
            )

        raw_error = payload.get("error")
        if raw_error is not None:
            return PriceItemResponse(
                symbol=symbol,
                price=None,
                asOfIso=None,
                source="error",
                error=str(raw_error),
            )

        raw_price = payload.get("c")
        if raw_price is None:
            return PriceItemResponse(
                symbol=symbol,
                price=None,
                asOfIso=None,
                source="error",
                error="Price unavailable from Finnhub.",
            )

        try:
            parsed_price = float(raw_price)
        except (TypeError, ValueError):
            return PriceItemResponse(
                symbol=symbol,
                price=None,
                asOfIso=None,
                source="error",
                error=f"Unexpected price value: {raw_price}",
            )

        if parsed_price <= 0:
            return PriceItemResponse(
                symbol=symbol,
                price=None,
                asOfIso=None,
                source="error",
                error="Finnhub returned a non-positive price.",
            )

        day_change_percent = _parse_day_change_percent(payload)
        return PriceItemResponse(
            symbol=symbol,
            price=parsed_price,
            dayChangePercent=day_change_percent,
            asOfIso=_now_iso(),
            source="live",
            error=None,
        )


def _normalize_symbols(symbols: list[str]) -> list[str]:
    normalized: list[str] = []
    seen: set[str] = set()
    for symbol in symbols:
        candidate = symbol.strip().upper()
        if not candidate or candidate in seen:
            continue
        seen.add(candidate)
        normalized.append(candidate)
    return normalized


def _is_fresh(fetched_at_epoch: float, ttl_seconds: int) -> bool:
    return (time.time() - fetched_at_epoch) < ttl_seconds


def _parse_day_change_percent(payload: dict[str, object]) -> float | None:
    direct_percent = _to_finite_float(payload.get("dp"))
    if direct_percent is not None:
        return direct_percent

    current_price = _to_finite_float(payload.get("c"))
    previous_close = _to_finite_float(payload.get("pc"))
    if current_price is None or previous_close is None or previous_close <= 0:
        return None

    return ((current_price - previous_close) / previous_close) * 100


def _to_finite_float(raw: object) -> float | None:
    try:
        parsed = float(raw)
    except (TypeError, ValueError):
        return None

    if not math.isfinite(parsed):
        return None
    return parsed


def _now_iso() -> str:
    return datetime.now(tz=UTC).isoformat()
