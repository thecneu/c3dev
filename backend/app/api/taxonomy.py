from __future__ import annotations

from fastapi import APIRouter

from ..errors import domain_call
from ..models import (
    ThemeGroupOptionResponse,
    ThemeOptionResponse,
    ThemeUpsertRequest,
    TickerTaxonomyItemResponse,
    TickerTaxonomyResponse,
    UpdateTickerTaxonomyRequest,
)
from ..repositories.taxonomy import (
    create_theme,
    create_theme_group,
    delete_theme,
    delete_theme_group,
    fetch_ticker_taxonomy,
    rename_theme,
    rename_theme_group,
    save_ticker_taxonomy,
)

router = APIRouter(prefix="/api")


@router.get("/ticker-taxonomy", response_model=TickerTaxonomyResponse)
def get_ticker_taxonomy() -> TickerTaxonomyResponse:
    return fetch_ticker_taxonomy()


@router.put("/ticker-taxonomy/{symbol}", response_model=TickerTaxonomyItemResponse)
def put_ticker_taxonomy(
    symbol: str,
    payload: UpdateTickerTaxonomyRequest,
) -> TickerTaxonomyItemResponse:
    return domain_call(save_ticker_taxonomy, symbol, payload)


@router.post("/themes", response_model=ThemeOptionResponse)
def post_theme(payload: ThemeUpsertRequest) -> ThemeOptionResponse:
    return domain_call(create_theme, payload.name)


@router.patch("/themes/{theme_id}", response_model=ThemeOptionResponse)
def patch_theme(theme_id: int, payload: ThemeUpsertRequest) -> ThemeOptionResponse:
    return domain_call(rename_theme, theme_id, payload.name)


@router.delete("/themes/{theme_id}")
def remove_theme(theme_id: int) -> dict[str, str]:
    domain_call(delete_theme, theme_id)
    return {"status": "ok"}


@router.post("/themes/{theme_id}/groups", response_model=ThemeGroupOptionResponse)
def post_theme_group(theme_id: int, payload: ThemeUpsertRequest) -> ThemeGroupOptionResponse:
    return domain_call(create_theme_group, theme_id, payload.name)


@router.patch("/theme-groups/{group_id}", response_model=ThemeGroupOptionResponse)
def patch_theme_group(group_id: int, payload: ThemeUpsertRequest) -> ThemeGroupOptionResponse:
    return domain_call(rename_theme_group, group_id, payload.name)


@router.delete("/theme-groups/{group_id}")
def remove_theme_group(group_id: int) -> dict[str, str]:
    domain_call(delete_theme_group, group_id)
    return {"status": "ok"}
