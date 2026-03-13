from __future__ import annotations

from datetime import UTC, datetime

from ..db import get_connection
from ..models import ImportedHoldingRow, ImportOwnerRequest, OwnerName
from ..seed import load_seed_payloads, save_owner_seed, seed_file_exists
from .imports_persistence import save_owner_import
from .shared import (
    OWNER_ORDER,
    _account_type_from_portfolio_type,
    _assign_row_cash,
    _assign_row_shares,
    _normalize_ticker_symbol,
)


def restore_seed_imports_if_empty() -> int:
    with get_connection() as connection:
        row = connection.execute("SELECT COUNT(1) AS row_count FROM holdings").fetchone()
        has_holdings = row is not None and int(row["row_count"]) > 0

    if has_holdings:
        return 0

    restored_count = 0
    for payload in load_seed_payloads():
        save_owner_import(payload, update_seed=False)
        restored_count += 1

    return restored_count


def ensure_seed_snapshot_from_db() -> int:
    if seed_file_exists():
        return 0

    payloads = _build_seed_payloads_from_db()
    for payload in payloads:
        save_owner_seed(payload)

    return len(payloads)


def _build_seed_payloads_from_db() -> list[ImportOwnerRequest]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                o.name AS owner_name,
                p.type AS portfolio_type,
                t.symbol AS ticker_symbol,
                t.type AS ticker_type,
                h.shares AS shares,
                h.cash_dollar AS cash_dollar
            FROM holdings h
            JOIN portfolios p ON p.id = h.portfolio_id
            JOIN owners o ON o.id = p.owner_id
            JOIN tickers t ON t.id = h.ticker_id
            """
        ).fetchall()

    if not rows:
        return []

    grouped_rows: dict[OwnerName, dict[str, ImportedHoldingRow]] = {
        owner: {} for owner in OWNER_ORDER
    }

    for row in rows:
        owner_name = str(row["owner_name"])
        if owner_name not in OWNER_ORDER:
            continue
        owner = owner_name

        portfolio_type = str(row["portfolio_type"])
        account_type = _account_type_from_portfolio_type(portfolio_type)
        if account_type is None:
            continue

        ticker = _normalize_ticker_symbol(str(row["ticker_symbol"]))
        if not ticker:
            continue

        owner_rows = grouped_rows[owner]
        seed_row = owner_rows.get(ticker)
        if seed_row is None:
            seed_row = ImportedHoldingRow(
                ticker=ticker,
                taxShares=None,
                tradShares=None,
                rothShares=None,
                taxCash=None,
                tradCash=None,
                rothCash=None,
            )
            owner_rows[ticker] = seed_row

        is_cash = str(row["ticker_type"]) == "cash" or ticker == "CASH"
        if is_cash:
            cash_value = float(row["cash_dollar"]) if row["cash_dollar"] is not None else None
            if cash_value is not None and cash_value > 0:
                _assign_row_cash(seed_row, account_type, cash_value)
            continue

        shares_value = float(row["shares"])
        if shares_value > 0:
            _assign_row_shares(seed_row, account_type, shares_value)

    payloads: list[ImportOwnerRequest] = []
    imported_at_iso = datetime.now(tz=UTC)
    for owner in OWNER_ORDER:
        owner_rows = list(grouped_rows[owner].values())
        if not owner_rows:
            continue

        payloads.append(
            ImportOwnerRequest(
                owner=owner,
                sourceFileName="seed-backfill",
                importedAtIso=imported_at_iso,
                rows=owner_rows,
            )
        )

    return payloads
