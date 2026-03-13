from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.imports import router as imports_router
from .api.portfolio import router as portfolio_router
from .api.prices import router as prices_router
from .api.taxonomy import router as taxonomy_router
from .api.watchlist import router as watchlist_router
from .db import init_db
from .dependencies import price_service as shared_price_service
from .errors import DomainValidationError
from .repositories.imports import ensure_seed_snapshot_from_db, restore_seed_imports_if_empty
from .repositories.taxonomy import ensure_taxonomy_seeds
from .settings import load_env_file

price_service = shared_price_service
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

app.include_router(portfolio_router)
app.include_router(taxonomy_router)
app.include_router(watchlist_router)
app.include_router(imports_router)
app.include_router(prices_router)


@app.exception_handler(DomainValidationError)
async def handle_domain_validation_error(
    _request: Request, exc: DomainValidationError
) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
