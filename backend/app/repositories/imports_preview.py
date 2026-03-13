from __future__ import annotations

import sqlite3

from ..db import get_connection
from ..models import (
    AccountType,
    ImportOwnerRequest,
    ImportPreviewAccountBreakdownResponse,
    ImportPreviewResponse,
    ImportPreviewSummaryResponse,
    OwnerName,
    StaleTickerTargetPreviewItemResponse,
)
from ..ticker_symbol import normalize_ticker_symbol
from .imports_parsing import build_import_entries
from .shared import (
    ACCOUNT_TO_PORTFOLIO_TYPE,
    ACCOUNT_TYPE_ORDER,
    _account_type_from_portfolio_type,
    _normalize_ticker_symbol,
)


def fetch_import_preview(payload: ImportOwnerRequest) -> ImportPreviewResponse:
    import_entries = build_import_entries(payload.rows)
    account_breakdown: list[ImportPreviewAccountBreakdownResponse] = []

    for account in ACCOUNT_TYPE_ORDER:
        rows = list(import_entries[account].values())
        total_reported_value = sum(row.reported_value for row in rows)
        cash_total = sum((row.cash_dollar or 0) for row in rows)
        account_breakdown.append(
            ImportPreviewAccountBreakdownResponse(
                accountType=account,
                rowCount=len(rows),
                totalReportedValue=total_reported_value,
                cashTotalDollar=cash_total,
                nonCashTotalDollar=total_reported_value - cash_total,
            )
        )

    with get_connection() as connection:
        current_rows_by_account = _count_owner_holdings_by_account(connection, payload.owner)
        stale_ticker_targets = _build_stale_ticker_target_preview(
            connection,
            owner=payload.owner,
            imported_symbols_by_account={
                account: set(import_entries[account].keys()) for account in ACCOUNT_TYPE_ORDER
            },
        )

    unique_tickers = {
        normalized for row in payload.rows if (normalized := _normalize_ticker_symbol(row.ticker))
    }
    sample_rows = sorted(payload.rows, key=lambda row: row.ticker.upper())[:40]

    return ImportPreviewResponse(
        summary=ImportPreviewSummaryResponse(
            owner=payload.owner,
            parsedRowCount=len(payload.rows),
            uniqueTickerCount=len(unique_tickers),
            currentDbRowsToReplace=sum(current_rows_by_account.values()),
            currentDbRowsByAccount=current_rows_by_account,
            accountBreakdown=account_breakdown,
        ),
        sampleRows=sample_rows,
        staleTickerTargets=stale_ticker_targets,
    )


def _count_owner_holdings_by_account(
    connection: sqlite3.Connection, owner_name: OwnerName
) -> dict[AccountType, int]:
    owner_row = connection.execute(
        "SELECT id FROM owners WHERE name = ?",
        (owner_name,),
    ).fetchone()
    if owner_row is None:
        return {account: 0 for account in ACCOUNT_TYPE_ORDER}

    rows = connection.execute(
        """
        SELECT p.type AS portfolio_type, COUNT(h.id) AS holding_count
        FROM portfolios p
        LEFT JOIN holdings h ON h.portfolio_id = p.id
        WHERE p.owner_id = ?
        GROUP BY p.type
        """,
        (int(owner_row["id"]),),
    ).fetchall()

    counts_by_portfolio_type = {
        str(row["portfolio_type"]): int(row["holding_count"]) for row in rows
    }

    return {
        account: counts_by_portfolio_type.get(ACCOUNT_TO_PORTFOLIO_TYPE[account], 0)
        for account in ACCOUNT_TYPE_ORDER
    }


def _build_stale_ticker_target_preview(
    connection: sqlite3.Connection,
    *,
    owner: OwnerName,
    imported_symbols_by_account: dict[AccountType, set[str]],
) -> list[StaleTickerTargetPreviewItemResponse]:
    rows = connection.execute(
        """
        SELECT
            p.type AS portfolio_type,
            t.symbol AS symbol,
            tt.target_pct_of_account AS target_pct_of_account
        FROM ticker_targets tt
        JOIN holdings h ON h.portfolio_id = tt.portfolio_id AND h.ticker_id = tt.ticker_id
        JOIN portfolios p ON p.id = tt.portfolio_id
        JOIN owners o ON o.id = p.owner_id
        JOIN tickers t ON t.id = tt.ticker_id
        WHERE o.name = ?
        ORDER BY p.type ASC, t.symbol ASC
        """,
        (owner,),
    ).fetchall()

    stale_targets: list[StaleTickerTargetPreviewItemResponse] = []
    for row in rows:
        account_type = _account_type_from_portfolio_type(str(row["portfolio_type"]))
        if account_type is None:
            continue

        ticker = normalize_ticker_symbol(str(row["symbol"]))
        if not ticker:
            continue

        if ticker in imported_symbols_by_account[account_type]:
            continue

        stale_targets.append(
            StaleTickerTargetPreviewItemResponse(
                accountType=account_type,
                ticker=ticker,
                targetPctOfAccount=float(row["target_pct_of_account"]),
            )
        )

    account_rank = {account: index for index, account in enumerate(ACCOUNT_TYPE_ORDER)}
    stale_targets.sort(key=lambda item: (account_rank[item.accountType], item.ticker))
    return stale_targets
