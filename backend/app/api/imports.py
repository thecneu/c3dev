from __future__ import annotations

from fastapi import APIRouter

from ..errors import domain_call
from ..models import ImportOwnerRequest, ImportPreviewResponse, PortfolioViewResponse
from ..repositories.imports import fetch_import_preview, save_owner_import
from ..repositories.portfolio import fetch_portfolio_view

router = APIRouter(prefix="/api")


@router.post("/import-owner", response_model=PortfolioViewResponse)
def post_import_owner(payload: ImportOwnerRequest) -> PortfolioViewResponse:
    domain_call(save_owner_import, payload)
    return fetch_portfolio_view()


@router.post("/import-owner/preview", response_model=ImportPreviewResponse)
def post_import_owner_preview(payload: ImportOwnerRequest) -> ImportPreviewResponse:
    return domain_call(fetch_import_preview, payload)
