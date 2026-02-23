from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .db import init_db
from .models import (
    ImportOwnerRequest,
    ImportPreviewResponse,
    PortfolioViewResponse,
    PricesResponse,
)
from .prices import FinnhubPriceService
from .repository import (
    ensure_seed_snapshot_from_db,
    fetch_import_preview,
    fetch_portfolio_view,
    restore_seed_imports_if_empty,
    save_owner_import,
)
from .settings import load_env_file

price_service = FinnhubPriceService(ttl_seconds=120)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_env_file()
    init_db()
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
