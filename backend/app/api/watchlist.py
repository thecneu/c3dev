from __future__ import annotations

from fastapi import APIRouter

from ..dependencies import price_service
from ..errors import DomainValidationError, domain_call
from ..models import (
    CreateWatchlistItemRequest,
    UpdateWatchlistItemRequest,
    WatchlistItemResponse,
    WatchlistItemsResponse,
)
from ..repositories.watchlist import (
    create_watchlist_item,
    delete_watchlist_item,
    fetch_watchlist_items,
    update_watchlist_item,
)

router = APIRouter(prefix="/api")


@router.get("/watchlist", response_model=WatchlistItemsResponse)
def get_watchlist() -> WatchlistItemsResponse:
    return WatchlistItemsResponse(items=fetch_watchlist_items())


@router.post("/watchlist", response_model=WatchlistItemResponse)
async def post_watchlist_item(payload: CreateWatchlistItemRequest) -> WatchlistItemResponse:
    normalized_ticker = payload.ticker.strip().upper()
    prices = await price_service.get_prices([normalized_ticker])
    item = prices[0] if prices else None
    if item is None or item.price is None or item.source == "error":
        raise DomainValidationError(f"Ticker '{normalized_ticker}' could not be validated.")

    return domain_call(create_watchlist_item, payload)


@router.patch("/watchlist/{item_id}", response_model=WatchlistItemResponse)
def patch_watchlist_item(
    item_id: int, payload: UpdateWatchlistItemRequest
) -> WatchlistItemResponse:
    return domain_call(update_watchlist_item, item_id, payload)


@router.delete("/watchlist/{item_id}")
def remove_watchlist_item(item_id: int) -> dict[str, str]:
    domain_call(delete_watchlist_item, item_id)
    return {"status": "ok"}
