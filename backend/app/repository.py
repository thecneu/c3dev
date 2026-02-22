from __future__ import annotations

import math
import sqlite3
from dataclasses import dataclass
from typing import Literal

from .db import get_connection
from .models import (
    AccountType,
    CashSummaryRowResponse,
    ImportedHoldingRow,
    ImportOwnerRequest,
    ImportPreviewAccountBreakdownResponse,
    ImportPreviewResponse,
    ImportPreviewSummaryResponse,
    OwnerName,
    PortfolioTableResponse,
    PortfolioTableRowResponse,
    PortfolioViewResponse,
)

PortfolioStorageType = Literal["taxable", "traditional", "roth"]

OWNER_ORDER: tuple[OwnerName, ...] = ("me", "wife")
ACCOUNT_TYPE_ORDER: tuple[AccountType, ...] = ("tax", "trad", "roth")
ACCOUNT_TO_PORTFOLIO_TYPE: dict[AccountType, PortfolioStorageType] = {
    "tax": "taxable",
    "trad": "traditional",
    "roth": "roth",
}
ACCOUNT_TO_PORTFOLIO_NAME: dict[AccountType, str] = {
    "tax": "Taxable",
    "trad": "Traditional IRA",
    "roth": "Roth IRA",
}


@dataclass(slots=True)
class ImportEntry:
    symbol: str
    shares: float
    reported_value: float


@dataclass(slots=True)
class PortfolioHolding:
    ticker: str
    shares: float
    reported_value: float


@dataclass(slots=True)
class TableRowDraft:
    ticker: str
    amount: float | None
    total_dollar: float
    is_cash: bool


def save_owner_import(payload: ImportOwnerRequest) -> None:
    with get_connection() as connection:
        owner_id = _ensure_owner(connection, payload.owner)
        portfolio_ids = _ensure_owner_portfolios(connection, owner_id)
        import_entries = _build_import_entries(payload.rows)
        if _count_import_entries(import_entries) == 0:
            raise ValueError("Import payload had no valid holdings to persist.")

        connection.executemany(
            "DELETE FROM holdings WHERE portfolio_id = ?",
            [(portfolio_ids[account],) for account in ACCOUNT_TYPE_ORDER],
        )

        for account in ACCOUNT_TYPE_ORDER:
            for entry in import_entries[account].values():
                ticker_id = _ensure_ticker(connection, entry.symbol)
                connection.execute(
                    """
                    INSERT INTO holdings (
                        portfolio_id,
                        ticker_id,
                        shares,
                        reported_value,
                        target_pct_of_node
                    ) VALUES (?, ?, ?, ?, NULL)
                    ON CONFLICT(portfolio_id, ticker_id)
                    DO UPDATE SET
                        shares = excluded.shares,
                        reported_value = excluded.reported_value
                    """,
                    (
                        portfolio_ids[account],
                        ticker_id,
                        entry.shares,
                        entry.reported_value,
                    ),
                )


def fetch_import_preview(payload: ImportOwnerRequest) -> ImportPreviewResponse:
    import_entries = _build_import_entries(payload.rows)
    account_breakdown: list[ImportPreviewAccountBreakdownResponse] = []

    for account in ACCOUNT_TYPE_ORDER:
        rows = list(import_entries[account].values())
        total_reported_value = sum(row.reported_value for row in rows)
        cash_total = sum(row.reported_value for row in rows if row.symbol == "CASH")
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

    unique_tickers = {row.ticker.strip().upper() for row in payload.rows if row.ticker.strip()}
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
    )


def fetch_portfolio_view() -> PortfolioViewResponse:
    with get_connection() as connection:
        owner_ids = _load_owner_ids(connection)
        tables: list[PortfolioTableResponse] = []

        for owner in OWNER_ORDER:
            owner_id = owner_ids.get(owner)
            portfolio_ids = _load_owner_portfolios(connection, owner_id) if owner_id else {}

            for account in ACCOUNT_TYPE_ORDER:
                portfolio_id = portfolio_ids.get(ACCOUNT_TO_PORTFOLIO_TYPE[account])
                holdings = _load_portfolio_holdings(connection, portfolio_id)
                tables.append(_build_table(owner, account, holdings))

        cash_summary = [
            CashSummaryRowResponse(
                owner=table.owner,
                type=table.type,
                title=table.title,
                cashTotalDollar=table.cashTotalDollar,
                portfolioTotalDollar=table.portfolioTotalDollar,
            )
            for table in tables
        ]

        return PortfolioViewResponse(cashSummary=cash_summary, tables=tables)


def _ensure_owner(connection: sqlite3.Connection, owner_name: OwnerName) -> int:
    connection.execute(
        "INSERT INTO owners (name) VALUES (?) ON CONFLICT(name) DO NOTHING",
        (owner_name,),
    )
    owner_row = connection.execute(
        "SELECT id FROM owners WHERE name = ?",
        (owner_name,),
    ).fetchone()
    if owner_row is None:
        raise RuntimeError(f"Owner not found after upsert: {owner_name}")
    return int(owner_row["id"])


def _ensure_owner_portfolios(
    connection: sqlite3.Connection, owner_id: int
) -> dict[AccountType, int]:
    for account in ACCOUNT_TYPE_ORDER:
        connection.execute(
            """
            INSERT INTO portfolios (owner_id, name, type)
            VALUES (?, ?, ?)
            ON CONFLICT(owner_id, type) DO UPDATE SET name = excluded.name
            """,
            (owner_id, ACCOUNT_TO_PORTFOLIO_NAME[account], ACCOUNT_TO_PORTFOLIO_TYPE[account]),
        )

    portfolio_rows = connection.execute(
        "SELECT id, type FROM portfolios WHERE owner_id = ?",
        (owner_id,),
    ).fetchall()

    account_to_id: dict[AccountType, int] = {}
    for row in portfolio_rows:
        portfolio_type = str(row["type"])
        for account, mapped_type in ACCOUNT_TO_PORTFOLIO_TYPE.items():
            if portfolio_type == mapped_type:
                account_to_id[account] = int(row["id"])

    missing = [account for account in ACCOUNT_TYPE_ORDER if account not in account_to_id]
    if missing:
        missing_values = ", ".join(missing)
        raise RuntimeError(f"Missing portfolios for owner_id={owner_id}: {missing_values}")

    return account_to_id


def _load_owner_ids(connection: sqlite3.Connection) -> dict[OwnerName, int]:
    rows = connection.execute(
        "SELECT id, name FROM owners WHERE name IN (?, ?)",
        OWNER_ORDER,
    ).fetchall()

    owner_ids: dict[OwnerName, int] = {}
    for row in rows:
        name = str(row["name"])
        if name in OWNER_ORDER:
            owner_ids[name] = int(row["id"])

    return owner_ids


def _load_owner_portfolios(
    connection: sqlite3.Connection, owner_id: int
) -> dict[PortfolioStorageType, int]:
    rows = connection.execute(
        "SELECT id, type FROM portfolios WHERE owner_id = ?",
        (owner_id,),
    ).fetchall()

    result: dict[PortfolioStorageType, int] = {}
    for row in rows:
        portfolio_type = str(row["type"])
        if portfolio_type in ACCOUNT_TO_PORTFOLIO_TYPE.values():
            result[portfolio_type] = int(row["id"])

    return result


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


def _ensure_ticker(connection: sqlite3.Connection, symbol: str) -> int:
    ticker_type = "cash" if symbol == "CASH" else "stock"
    connection.execute(
        """
        INSERT INTO tickers (symbol, type)
        VALUES (?, ?)
        ON CONFLICT(symbol) DO NOTHING
        """,
        (symbol, ticker_type),
    )
    ticker_row = connection.execute(
        "SELECT id FROM tickers WHERE symbol = ?",
        (symbol,),
    ).fetchone()
    if ticker_row is None:
        raise RuntimeError(f"Ticker not found after upsert: {symbol}")
    return int(ticker_row["id"])


def _load_portfolio_holdings(
    connection: sqlite3.Connection, portfolio_id: int | None
) -> list[PortfolioHolding]:
    if portfolio_id is None:
        return []

    rows = connection.execute(
        """
        SELECT
            t.symbol AS ticker,
            h.shares AS shares,
            h.reported_value AS reported_value
        FROM holdings h
        JOIN tickers t ON t.id = h.ticker_id
        WHERE h.portfolio_id = ?
          AND h.reported_value IS NOT NULL
          AND h.reported_value > 0
        """,
        (portfolio_id,),
    ).fetchall()

    return [
        PortfolioHolding(
            ticker=str(row["ticker"]),
            shares=float(row["shares"]),
            reported_value=float(row["reported_value"]),
        )
        for row in rows
    ]


def _build_table(
    owner: OwnerName, account: AccountType, holdings: list[PortfolioHolding]
) -> PortfolioTableResponse:
    drafts: list[TableRowDraft] = []
    for holding in holdings:
        is_cash = holding.ticker == "CASH"
        if not is_cash and holding.shares <= 0:
            continue

        drafts.append(
            TableRowDraft(
                ticker=holding.ticker,
                amount=None if is_cash else holding.shares,
                total_dollar=holding.reported_value,
                is_cash=is_cash,
            )
        )

    portfolio_total = sum(row.total_dollar for row in drafts)

    drafts.sort(
        key=lambda row: (
            0 if row.is_cash else 1,
            -(row.total_dollar / portfolio_total if portfolio_total > 0 else 0.0),
            row.ticker,
        )
    )

    rows: list[PortfolioTableRowResponse] = []
    for row in drafts:
        percent = row.total_dollar / portfolio_total if portfolio_total > 0 else 0.0
        rows.append(
            PortfolioTableRowResponse(
                ticker=row.ticker,
                amount=row.amount,
                totalDollar=row.total_dollar,
                percentOfPortfolio=percent,
                isCash=row.is_cash,
            )
        )

    cash_total = next((row.totalDollar for row in rows if row.isCash), 0.0)
    return PortfolioTableResponse(
        owner=owner,
        type=account,
        title=f"{_owner_label(owner)} - {_type_label(account)}",
        rows=rows,
        portfolioTotalDollar=portfolio_total,
        cashTotalDollar=cash_total,
    )


def _owner_label(owner: OwnerName) -> str:
    return "Me" if owner == "me" else "Wife"


def _type_label(account: AccountType) -> str:
    if account == "tax":
        return "Tax"
    if account == "trad":
        return "Trad"
    return "Roth"


def _shares_for_account(row: ImportedHoldingRow, account: AccountType) -> float | None:
    if account == "tax":
        return row.taxShares
    if account == "trad":
        return row.tradShares
    return row.rothShares


def _dollar_for_account(row: ImportedHoldingRow, account: AccountType) -> float | None:
    if account == "tax":
        return row.taxCash
    if account == "trad":
        return row.tradCash
    return row.rothCash


def _build_import_entries(
    rows: list[ImportedHoldingRow],
) -> dict[AccountType, dict[str, ImportEntry]]:
    by_account: dict[AccountType, dict[str, ImportEntry]] = {
        account: {} for account in ACCOUNT_TYPE_ORDER
    }
    seen_symbols_by_account: dict[AccountType, set[str]] = {
        account: set() for account in ACCOUNT_TYPE_ORDER
    }
    duplicate_symbols_by_account: dict[AccountType, set[str]] = {
        account: set() for account in ACCOUNT_TYPE_ORDER
    }

    for row in rows:
        symbol = row.ticker.strip().upper()
        if not symbol:
            continue

        is_cash = symbol == "CASH"
        for account in ACCOUNT_TYPE_ORDER:
            shares_value = _shares_for_account(row, account)
            reported_value = _dollar_for_account(row, account)
            if reported_value is None or reported_value <= 0:
                continue
            if not math.isfinite(reported_value):
                raise ValueError(
                    f"Non-finite reported value for symbol '{symbol}' in account '{account}'."
                )

            if not is_cash and (shares_value is None or shares_value <= 0):
                continue
            if shares_value is not None and not math.isfinite(shares_value):
                raise ValueError(f"Non-finite shares for symbol '{symbol}' in account '{account}'.")

            if symbol in seen_symbols_by_account[account]:
                duplicate_symbols_by_account[account].add(symbol)
            seen_symbols_by_account[account].add(symbol)

            by_account[account][symbol] = ImportEntry(
                symbol=symbol,
                shares=0.0 if shares_value is None else float(shares_value),
                reported_value=float(reported_value),
            )

    duplicate_messages: list[str] = []
    for account in ACCOUNT_TYPE_ORDER:
        if duplicate_symbols_by_account[account]:
            symbols_for_account = ", ".join(sorted(duplicate_symbols_by_account[account]))
            duplicate_messages.append(f"{account}: {symbols_for_account}")
    if duplicate_messages:
        duplicates_text = "; ".join(duplicate_messages)
        raise ValueError(
            "Duplicate ticker rows detected in import payload. "
            f"Resolve duplicates before import: {duplicates_text}."
        )

    return by_account


def _count_import_entries(
    by_account: dict[AccountType, dict[str, ImportEntry]],
) -> int:
    return sum(len(entries) for entries in by_account.values())
