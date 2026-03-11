from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .db import init_db
from .models import (
    AccountType,
    CreateWatchlistItemRequest,
    ImportOwnerRequest,
    ImportPreviewResponse,
    OwnerName,
    PortfolioTargetItemResponse,
    PortfolioTargetsResponse,
    PortfolioViewResponse,
    PricesResponse,
    ThemeGroupOptionResponse,
    ThemeOptionResponse,
    ThemeUpsertRequest,
    TickerTargetItemResponse,
    TickerTargetsResponse,
    TickerTaxonomyItemResponse,
    TickerTaxonomyResponse,
    UpdateTickerTaxonomyRequest,
    UpdateWatchlistItemRequest,
    UpsertPortfolioTargetRequest,
    UpsertTickerTargetRequest,
    UpsertTickerTargetsBatchRequest,
    WatchlistItemResponse,
    WatchlistItemsResponse,
)
from .prices import FinnhubPriceService
from .repository import (
    create_theme,
    create_theme_group,
    create_watchlist_item,
    delete_theme,
    delete_watchlist_item,
    ensure_seed_snapshot_from_db,
    ensure_taxonomy_seeds,
    fetch_import_preview,
    fetch_portfolio_targets,
    fetch_portfolio_view,
    fetch_ticker_targets,
    fetch_ticker_taxonomy,
    fetch_watchlist_items,
    rename_theme,
    restore_seed_imports_if_empty,
    save_owner_import,
    save_ticker_taxonomy,
    update_watchlist_item,
    upsert_portfolio_target,
    upsert_ticker_target,
    upsert_ticker_targets_batch,
)
from .settings import load_env_file

price_service = FinnhubPriceService(ttl_seconds=120)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_env_file()
    init_db()
    ensure_taxonomy_seeds()
    restored_count = restore_seed_imports_if_empty()
    if restored_count > 0:
        logger.info("Restored %s owner import payload(s) from local seed file.", restored_count)

    seeded_count = ensure_seed_snapshot_from_db()
    if seeded_count > 0:
        logger.info(
            "Created local seed snapshot for %s owner(s) from current DB holdings.", seeded_count
        )
    try:
        yield
    finally:
        await price_service.aclose()


app = FastAPI(title="c3 API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/portfolio-view", response_model=PortfolioViewResponse)
def get_portfolio_view() -> PortfolioViewResponse:
    return fetch_portfolio_view()


@app.get("/api/ticker-taxonomy", response_model=TickerTaxonomyResponse)
def get_ticker_taxonomy() -> TickerTaxonomyResponse:
    return fetch_ticker_taxonomy()


@app.get("/api/portfolio-targets", response_model=PortfolioTargetsResponse)
def get_portfolio_targets() -> PortfolioTargetsResponse:
    return PortfolioTargetsResponse(targets=fetch_portfolio_targets())


@app.get("/api/ticker-targets/{owner}", response_model=TickerTargetsResponse)
def get_ticker_targets(owner: OwnerName) -> TickerTargetsResponse:
    return TickerTargetsResponse(targets=fetch_ticker_targets(owner))


@app.put(
    "/api/portfolio-targets/{owner}/{account_type}",
    response_model=PortfolioTargetItemResponse,
)
def put_portfolio_target(
    owner: OwnerName,
    account_type: AccountType,
    payload: UpsertPortfolioTargetRequest,
) -> PortfolioTargetItemResponse:
    try:
        return upsert_portfolio_target(
            owner=owner,
            account_type=account_type,
            cash_target_pct=payload.cashTargetPct,
            core_target_pct=payload.coreTargetPct,
            growth_target_pct=payload.growthTargetPct,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.put(
    "/api/ticker-targets/{owner}/{account_type}/{ticker}",
    response_model=TickerTargetItemResponse,
)
def put_ticker_target(
    owner: OwnerName,
    account_type: AccountType,
    ticker: str,
    payload: UpsertTickerTargetRequest,
) -> TickerTargetItemResponse:
    try:
        return upsert_ticker_target(
            owner=owner,
            account_type=account_type,
            ticker=ticker,
            target_pct_of_account=payload.targetPctOfAccount,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.put(
    "/api/ticker-targets/{owner}/{account_type}",
    response_model=TickerTargetsResponse,
)
def put_ticker_targets_batch(
    owner: OwnerName,
    account_type: AccountType,
    payload: UpsertTickerTargetsBatchRequest,
) -> TickerTargetsResponse:
    try:
        return TickerTargetsResponse(
            targets=upsert_ticker_targets_batch(
                owner=owner,
                account_type=account_type,
                targets=payload.targets,
            )
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.put("/api/ticker-taxonomy/{symbol}", response_model=TickerTaxonomyItemResponse)
def put_ticker_taxonomy(
    symbol: str,
    payload: UpdateTickerTaxonomyRequest,
) -> TickerTaxonomyItemResponse:
    try:
        return save_ticker_taxonomy(symbol, payload)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/themes", response_model=ThemeOptionResponse)
def post_theme(payload: ThemeUpsertRequest) -> ThemeOptionResponse:
    try:
        return create_theme(payload.name)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/themes/{theme_id}/groups", response_model=ThemeGroupOptionResponse)
def post_theme_group(theme_id: int, payload: ThemeUpsertRequest) -> ThemeGroupOptionResponse:
    try:
        return create_theme_group(theme_id, payload.name)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/watchlist", response_model=WatchlistItemsResponse)
def get_watchlist() -> WatchlistItemsResponse:
    return WatchlistItemsResponse(items=fetch_watchlist_items())


@app.post("/api/watchlist", response_model=WatchlistItemResponse)
async def post_watchlist_item(payload: CreateWatchlistItemRequest) -> WatchlistItemResponse:
    normalized_ticker = payload.ticker.strip().upper()
    prices = await price_service.get_prices([normalized_ticker])
    item = prices[0] if prices else None
    if item is None or item.price is None or item.source == "error":
        raise HTTPException(
            status_code=422,
            detail=f"Ticker '{normalized_ticker}' could not be validated.",
        )

    try:
        return create_watchlist_item(payload)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.patch("/api/watchlist/{item_id}", response_model=WatchlistItemResponse)
def patch_watchlist_item(
    item_id: int, payload: UpdateWatchlistItemRequest
) -> WatchlistItemResponse:
    try:
        return update_watchlist_item(item_id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.delete("/api/watchlist/{item_id}")
def remove_watchlist_item(item_id: int) -> dict[str, str]:
    try:
        delete_watchlist_item(item_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"status": "ok"}


@app.patch("/api/themes/{theme_id}", response_model=ThemeOptionResponse)
def patch_theme(theme_id: int, payload: ThemeUpsertRequest) -> ThemeOptionResponse:
    try:
        return rename_theme(theme_id, payload.name)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.delete("/api/themes/{theme_id}")
def remove_theme(theme_id: int) -> dict[str, str]:
    try:
        delete_theme(theme_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"status": "ok"}


@app.post("/api/import-owner", response_model=PortfolioViewResponse)
def post_import_owner(payload: ImportOwnerRequest) -> PortfolioViewResponse:
    try:
        save_owner_import(payload)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return fetch_portfolio_view()


@app.post("/api/import-owner/preview", response_model=ImportPreviewResponse)
def post_import_owner_preview(payload: ImportOwnerRequest) -> ImportPreviewResponse:
    try:
        return fetch_import_preview(payload)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/prices", response_model=PricesResponse)
async def get_prices(
    symbols: Annotated[str, Query(description="Comma-separated ticker symbols.")] = "",
) -> PricesResponse:
    symbol_list = [symbol for symbol in symbols.split(",") if symbol.strip()]
    return PricesResponse(prices=await price_service.get_prices(symbol_list))
