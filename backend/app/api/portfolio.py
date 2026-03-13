from __future__ import annotations

from fastapi import APIRouter

from ..errors import domain_call
from ..models import (
    AccountType,
    OwnerName,
    PortfolioTargetItemResponse,
    PortfolioTargetsResponse,
    PortfolioViewResponse,
    TickerTargetItemResponse,
    TickerTargetsResponse,
    UpsertPortfolioTargetRequest,
    UpsertTickerTargetRequest,
    UpsertTickerTargetsBatchRequest,
)
from ..repositories.portfolio import (
    fetch_portfolio_targets,
    fetch_portfolio_view,
    fetch_ticker_targets,
    upsert_portfolio_target,
    upsert_ticker_target,
    upsert_ticker_targets_batch,
)

router = APIRouter(prefix="/api")


@router.get("/portfolio-view", response_model=PortfolioViewResponse)
def get_portfolio_view() -> PortfolioViewResponse:
    return fetch_portfolio_view()


@router.get("/portfolio-targets", response_model=PortfolioTargetsResponse)
def get_portfolio_targets() -> PortfolioTargetsResponse:
    return PortfolioTargetsResponse(targets=fetch_portfolio_targets())


@router.get("/ticker-targets/{owner}", response_model=TickerTargetsResponse)
def get_ticker_targets(owner: OwnerName) -> TickerTargetsResponse:
    return TickerTargetsResponse(targets=fetch_ticker_targets(owner))


@router.put(
    "/portfolio-targets/{owner}/{account_type}",
    response_model=PortfolioTargetItemResponse,
)
def put_portfolio_target(
    owner: OwnerName,
    account_type: AccountType,
    payload: UpsertPortfolioTargetRequest,
) -> PortfolioTargetItemResponse:
    return domain_call(
        upsert_portfolio_target,
        owner=owner,
        account_type=account_type,
        cash_target_pct=payload.cashTargetPct,
        core_target_pct=payload.coreTargetPct,
        growth_target_pct=payload.growthTargetPct,
    )


@router.put(
    "/ticker-targets/{owner}/{account_type}/{ticker}",
    response_model=TickerTargetItemResponse,
)
def put_ticker_target(
    owner: OwnerName,
    account_type: AccountType,
    ticker: str,
    payload: UpsertTickerTargetRequest,
) -> TickerTargetItemResponse:
    return domain_call(
        upsert_ticker_target,
        owner=owner,
        account_type=account_type,
        ticker=ticker,
        target_pct_of_account=payload.targetPctOfAccount,
    )


@router.put(
    "/ticker-targets/{owner}/{account_type}",
    response_model=TickerTargetsResponse,
)
def put_ticker_targets_batch(
    owner: OwnerName,
    account_type: AccountType,
    payload: UpsertTickerTargetsBatchRequest,
) -> TickerTargetsResponse:
    return TickerTargetsResponse(
        targets=domain_call(
            upsert_ticker_targets_batch,
            owner=owner,
            account_type=account_type,
            targets=payload.targets,
        )
    )
