from __future__ import annotations

import sqlite3

from ..db import get_connection
from ..models import AccountType, OwnerName, PortfolioPositionResponse, PortfolioViewResponse
from .shared import (
    ACCOUNT_TO_PORTFOLIO_TYPE,
    ACCOUNT_TYPE_ORDER,
    OWNER_ORDER,
    PortfolioHolding,
    _load_owner_ids,
    _load_owner_portfolios,
    _normalize_ticker_symbol,
)


def fetch_portfolio_view() -> PortfolioViewResponse:
    with get_connection() as connection:
        owner_ids = _load_owner_ids(connection)
        positions: list[PortfolioPositionResponse] = []

        for owner in OWNER_ORDER:
            owner_id = owner_ids.get(owner)
            portfolio_ids = _load_owner_portfolios(connection, owner_id) if owner_id else {}

            for account in ACCOUNT_TYPE_ORDER:
                portfolio_id = portfolio_ids.get(ACCOUNT_TO_PORTFOLIO_TYPE[account])
                holdings = _load_portfolio_holdings(connection, portfolio_id)
                positions.extend(_build_positions(owner, account, holdings))

        return PortfolioViewResponse(positions=positions)


def _load_portfolio_holdings(
    connection: sqlite3.Connection, portfolio_id: int | None
) -> list[PortfolioHolding]:
    if portfolio_id is None:
        return []

    rows = connection.execute(
        """
        SELECT
            t.symbol AS ticker,
            t.type AS ticker_type,
            h.shares AS shares,
            h.cash_dollar AS cash_dollar
        FROM holdings h
        JOIN tickers t ON t.id = h.ticker_id
        WHERE h.portfolio_id = ?
        """,
        (portfolio_id,),
    ).fetchall()

    return [
        PortfolioHolding(
            ticker=str(row["ticker"]),
            ticker_type=str(row["ticker_type"]),
            shares=float(row["shares"]),
            cash_dollar=float(row["cash_dollar"]) if row["cash_dollar"] is not None else None,
        )
        for row in rows
    ]


def _build_positions(
    owner: OwnerName, account: AccountType, holdings: list[PortfolioHolding]
) -> list[PortfolioPositionResponse]:
    positions: list[PortfolioPositionResponse] = []

    for holding in holdings:
        ticker = _normalize_ticker_symbol(holding.ticker)
        if not ticker:
            continue

        is_cash = ticker == "CASH" or holding.ticker_type == "cash"

        if is_cash:
            cash_dollar = holding.cash_dollar
            if cash_dollar is None or cash_dollar <= 0:
                continue
            positions.append(
                PortfolioPositionResponse(
                    owner=owner,
                    accountType=account,
                    ticker=ticker,
                    shares=None,
                    cashDollar=cash_dollar,
                    isCash=True,
                )
            )
            continue

        if holding.shares <= 0:
            continue

        positions.append(
            PortfolioPositionResponse(
                owner=owner,
                accountType=account,
                ticker=ticker,
                shares=holding.shares,
                cashDollar=None,
                isCash=False,
            )
        )

    positions.sort(key=lambda position: position.ticker)
    return positions
