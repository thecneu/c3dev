from __future__ import annotations

from datetime import UTC, datetime

from ..db import get_connection
from ..models import (
    AccountType,
    OwnerName,
    PortfolioTargetItemResponse,
    TickerTargetItemResponse,
    UpsertTickerTargetItemRequest,
)
from ..ticker_symbol import normalize_ticker_symbol
from .shared import (
    ACCOUNT_TO_PORTFOLIO_NAME,
    ACCOUNT_TYPE_ORDER,
    OWNER_ORDER,
    _account_type_from_portfolio_type,
    _ensure_owner,
    _ensure_owner_portfolios,
    _normalize_ticker_symbol,
    _validate_target_distribution,
    _validate_ticker_target_percent,
)


def fetch_portfolio_targets() -> list[PortfolioTargetItemResponse]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                o.name AS owner_name,
                p.type AS portfolio_type,
                pt.cash_target_pct AS cash_target_pct,
                pt.core_target_pct AS core_target_pct,
                pt.growth_target_pct AS growth_target_pct
            FROM portfolio_targets pt
            JOIN portfolios p ON p.id = pt.portfolio_id
            JOIN owners o ON o.id = p.owner_id
            """
        ).fetchall()

    items: list[PortfolioTargetItemResponse] = []
    for row in rows:
        owner_name = str(row["owner_name"])
        portfolio_type = str(row["portfolio_type"])
        account_type = _account_type_from_portfolio_type(portfolio_type)
        if owner_name not in OWNER_ORDER or account_type is None:
            continue

        items.append(
            PortfolioTargetItemResponse(
                owner=owner_name,
                accountType=account_type,
                cashTargetPct=float(row["cash_target_pct"]),
                coreTargetPct=float(row["core_target_pct"]),
                growthTargetPct=float(row["growth_target_pct"]),
            )
        )

    owner_rank = {owner: index for index, owner in enumerate(OWNER_ORDER)}
    account_rank = {account: index for index, account in enumerate(ACCOUNT_TYPE_ORDER)}
    items.sort(key=lambda item: (owner_rank[item.owner], account_rank[item.accountType]))
    return items


def upsert_portfolio_target(
    *,
    owner: OwnerName,
    account_type: AccountType,
    cash_target_pct: float,
    core_target_pct: float,
    growth_target_pct: float,
) -> PortfolioTargetItemResponse:
    _validate_target_distribution(
        cash_target_pct=cash_target_pct,
        core_target_pct=core_target_pct,
        growth_target_pct=growth_target_pct,
    )

    with get_connection() as connection:
        owner_id = _ensure_owner(connection, owner)
        portfolio_ids = _ensure_owner_portfolios(connection, owner_id)
        portfolio_id = portfolio_ids[account_type]
        updated_at_iso = datetime.now(tz=UTC).isoformat()

        connection.execute(
            """
            INSERT INTO portfolio_targets (
                portfolio_id,
                cash_target_pct,
                core_target_pct,
                growth_target_pct,
                updated_at_iso
            ) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(portfolio_id)
            DO UPDATE SET
                cash_target_pct = excluded.cash_target_pct,
                core_target_pct = excluded.core_target_pct,
                growth_target_pct = excluded.growth_target_pct,
                updated_at_iso = excluded.updated_at_iso
            """,
            (
                portfolio_id,
                cash_target_pct,
                core_target_pct,
                growth_target_pct,
                updated_at_iso,
            ),
        )

    return PortfolioTargetItemResponse(
        owner=owner,
        accountType=account_type,
        cashTargetPct=cash_target_pct,
        coreTargetPct=core_target_pct,
        growthTargetPct=growth_target_pct,
    )


def fetch_ticker_targets(owner: OwnerName) -> list[TickerTargetItemResponse]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                p.type AS portfolio_type,
                t.symbol AS symbol,
                tt.target_pct_of_account AS target_pct_of_account
            FROM ticker_targets tt
            JOIN portfolios p ON p.id = tt.portfolio_id
            JOIN owners o ON o.id = p.owner_id
            JOIN tickers t ON t.id = tt.ticker_id
            WHERE o.name = ?
            """,
            (owner,),
        ).fetchall()

    items: list[TickerTargetItemResponse] = []
    for row in rows:
        account_type = _account_type_from_portfolio_type(str(row["portfolio_type"]))
        if account_type is None:
            continue

        ticker = normalize_ticker_symbol(str(row["symbol"]))
        if not ticker:
            continue

        items.append(
            TickerTargetItemResponse(
                owner=owner,
                accountType=account_type,
                ticker=ticker,
                targetPctOfAccount=float(row["target_pct_of_account"]),
            )
        )

    account_rank = {account: index for index, account in enumerate(ACCOUNT_TYPE_ORDER)}
    items.sort(key=lambda item: (account_rank[item.accountType], item.ticker))
    return items


def upsert_ticker_target(
    *,
    owner: OwnerName,
    account_type: AccountType,
    ticker: str,
    target_pct_of_account: float,
) -> TickerTargetItemResponse:
    _validate_ticker_target_percent(target_pct_of_account)

    with get_connection() as connection:
        owner_id = _ensure_owner(connection, owner)
        portfolio_ids = _ensure_owner_portfolios(connection, owner_id)
        portfolio_id = portfolio_ids[account_type]
        ticker_id, normalized_ticker = _resolve_targetable_ticker_in_portfolio(
            connection,
            portfolio_id=portfolio_id,
            account_type=account_type,
            ticker=ticker,
        )
        updated_at_iso = datetime.now(tz=UTC).isoformat()

        connection.execute(
            """
            INSERT INTO ticker_targets (
                portfolio_id,
                ticker_id,
                target_pct_of_account,
                updated_at_iso
            ) VALUES (?, ?, ?, ?)
            ON CONFLICT(portfolio_id, ticker_id)
            DO UPDATE SET
                target_pct_of_account = excluded.target_pct_of_account,
                updated_at_iso = excluded.updated_at_iso
            """,
            (portfolio_id, ticker_id, target_pct_of_account, updated_at_iso),
        )

    return TickerTargetItemResponse(
        owner=owner,
        accountType=account_type,
        ticker=normalized_ticker,
        targetPctOfAccount=target_pct_of_account,
    )


def upsert_ticker_targets_batch(
    *,
    owner: OwnerName,
    account_type: AccountType,
    targets: list[UpsertTickerTargetItemRequest],
) -> list[TickerTargetItemResponse]:
    normalized_targets: list[tuple[str, float]] = []
    seen_tickers: set[str] = set()
    for target in targets:
        normalized_ticker = _normalize_ticker_symbol(target.ticker)
        if not normalized_ticker:
            raise ValueError("Ticker symbol is required.")
        if normalized_ticker in seen_tickers:
            raise ValueError(f"Duplicate ticker '{normalized_ticker}' in batch payload.")
        seen_tickers.add(normalized_ticker)
        _validate_ticker_target_percent(target.targetPctOfAccount)
        normalized_targets.append((normalized_ticker, target.targetPctOfAccount))

    with get_connection() as connection:
        owner_id = _ensure_owner(connection, owner)
        portfolio_ids = _ensure_owner_portfolios(connection, owner_id)
        portfolio_id = portfolio_ids[account_type]
        updated_at_iso = datetime.now(tz=UTC).isoformat()

        results: list[TickerTargetItemResponse] = []
        for ticker, target_pct_of_account in normalized_targets:
            ticker_id, normalized_ticker = _resolve_targetable_ticker_in_portfolio(
                connection,
                portfolio_id=portfolio_id,
                account_type=account_type,
                ticker=ticker,
            )

            connection.execute(
                """
                INSERT INTO ticker_targets (
                    portfolio_id,
                    ticker_id,
                    target_pct_of_account,
                    updated_at_iso
                ) VALUES (?, ?, ?, ?)
                ON CONFLICT(portfolio_id, ticker_id)
                DO UPDATE SET
                    target_pct_of_account = excluded.target_pct_of_account,
                    updated_at_iso = excluded.updated_at_iso
                """,
                (portfolio_id, ticker_id, target_pct_of_account, updated_at_iso),
            )

            results.append(
                TickerTargetItemResponse(
                    owner=owner,
                    accountType=account_type,
                    ticker=normalized_ticker,
                    targetPctOfAccount=target_pct_of_account,
                )
            )

    return results


def _resolve_targetable_ticker_in_portfolio(
    connection: object,
    *,
    portfolio_id: int,
    account_type: AccountType,
    ticker: str,
) -> tuple[int, str]:
    normalized_ticker = _normalize_ticker_symbol(ticker)
    if not normalized_ticker:
        raise ValueError("Ticker symbol is required.")

    ticker_row = connection.execute(
        """
        SELECT id, type
        FROM tickers
        WHERE symbol = ?
        """,
        (normalized_ticker,),
    ).fetchone()
    if ticker_row is None:
        raise ValueError(f"Ticker '{normalized_ticker}' not found.")

    ticker_id = int(ticker_row["id"])
    ticker_type = str(ticker_row["type"])
    is_cash = ticker_type == "cash" or normalized_ticker == "CASH"
    if is_cash:
        raise ValueError("Cash ticker targets are not supported.")

    holding_row = connection.execute(
        """
        SELECT 1
        FROM holdings
        WHERE portfolio_id = ? AND ticker_id = ?
        """,
        (portfolio_id, ticker_id),
    ).fetchone()
    if holding_row is None:
        account_name = ACCOUNT_TO_PORTFOLIO_NAME[account_type]
        raise ValueError(f"Ticker '{normalized_ticker}' is not currently held in {account_name}.")

    return ticker_id, normalized_ticker
