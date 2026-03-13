from __future__ import annotations

import math
import sqlite3
from dataclasses import dataclass
from typing import Literal

from ..models import AccountType, AssetType, ImportedHoldingRow, OwnerName, StrategyBucket
from ..ticker_symbol import normalize_ticker_symbol

PortfolioStorageType = Literal["taxable", "traditional", "roth"]

OWNER_ORDER: tuple[OwnerName, ...] = ("me", "wife")
ACCOUNT_TYPE_ORDER: tuple[AccountType, ...] = ("tax", "trad", "roth")
ACCOUNT_TO_PORTFOLIO_TYPE: dict[AccountType, PortfolioStorageType] = {
    "tax": "taxable",
    "trad": "traditional",
    "roth": "roth",
}
PORTFOLIO_TO_ACCOUNT_TYPE: dict[PortfolioStorageType, AccountType] = {
    portfolio_type: account for account, portfolio_type in ACCOUNT_TO_PORTFOLIO_TYPE.items()
}
ACCOUNT_TO_PORTFOLIO_NAME: dict[AccountType, str] = {
    "tax": "Taxable",
    "trad": "Traditional IRA",
    "roth": "Roth IRA",
}
BUCKETS: tuple[StrategyBucket, ...] = ("core", "growth")
CORE_ETF_THEME_NAMES: set[str] = {"broad", "tech"}
SEED_THEME_NAMES: tuple[str, ...] = (
    "broad",
    "tech",
    "data center",
    "energy",
    "crypto",
    "biotech",
    "quantum",
    "drones/defense",
    "semis",
    "space",
    "hardware",
)
SYSTEM_THEME_NAMES: set[str] = {"broad", "tech"}
TARGET_SUM_TOLERANCE = 1e-6


@dataclass(slots=True)
class ImportEntry:
    symbol: str
    shares: float
    cash_dollar: float | None
    reported_value: float


@dataclass(slots=True)
class PortfolioHolding:
    ticker: str
    ticker_type: str
    shares: float
    cash_dollar: float | None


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


def _account_type_from_portfolio_type(
    portfolio_type: str,
) -> AccountType | None:
    if portfolio_type not in PORTFOLIO_TO_ACCOUNT_TYPE:
        return None
    return PORTFOLIO_TO_ACCOUNT_TYPE[portfolio_type]


def _assign_row_shares(row: ImportedHoldingRow, account: AccountType, value: float) -> None:
    if account == "tax":
        row.taxShares = value
        return
    if account == "trad":
        row.tradShares = value
        return
    row.rothShares = value


def _assign_row_cash(row: ImportedHoldingRow, account: AccountType, value: float) -> None:
    if account == "tax":
        row.taxCash = value
        return
    if account == "trad":
        row.tradCash = value
        return
    row.rothCash = value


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


def _read_asset_type(raw: object) -> AssetType | None:
    if raw is None:
        return None
    value = str(raw)
    if value == "stock" or value == "etf":
        return value
    return None


def _read_strategy_bucket(raw: object) -> StrategyBucket | None:
    if raw is None:
        return None
    value = str(raw)
    if value == "core" or value == "growth":
        return value
    return None


def _normalize_theme_name(raw: str) -> str:
    compact = " ".join(raw.strip().split())
    return compact.lower()


def _validate_taxonomy_combination(
    *,
    is_cash: bool,
    asset_type: AssetType | None,
    strategy_bucket: StrategyBucket | None,
    theme_name: str | None,
    group_name: str | None,
) -> None:
    if is_cash:
        if (
            asset_type is not None
            or strategy_bucket is not None
            or theme_name is not None
            or group_name is not None
        ):
            raise ValueError("Cash ticker taxonomy cannot include type, bucket, theme, or group.")
        return

    if asset_type is None:
        if strategy_bucket is not None or theme_name is not None or group_name is not None:
            raise ValueError(
                "Unclassified non-cash tickers must keep bucket, theme, and group empty."
            )
        return

    if strategy_bucket is None and theme_name is not None:
        raise ValueError("Theme cannot be set without a strategy bucket.")
    if theme_name is None and group_name is not None:
        raise ValueError("Group cannot be set without a theme.")

    if strategy_bucket == "core" and asset_type == "etf":
        if theme_name is None:
            raise ValueError("Core ETFs must use the 'broad' or 'tech' theme.")
        normalized_theme_name = _normalize_theme_name(theme_name)
        if normalized_theme_name not in CORE_ETF_THEME_NAMES:
            raise ValueError("Core ETFs must use the 'broad' or 'tech' theme.")


def _validate_target_distribution(
    *,
    cash_target_pct: float,
    core_target_pct: float,
    growth_target_pct: float,
) -> None:
    values = (cash_target_pct, core_target_pct, growth_target_pct)
    labels = ("cash", "core", "growth")
    for label, value in zip(labels, values, strict=True):
        if not math.isfinite(value):
            raise ValueError(f"Target '{label}' must be a finite number.")
        if value < 0 or value > 1:
            raise ValueError(f"Target '{label}' must be between 0 and 1.")

    total = cash_target_pct + core_target_pct + growth_target_pct
    if not math.isclose(total, 1.0, abs_tol=TARGET_SUM_TOLERANCE):
        raise ValueError("Target percentages must sum to 1.0.")


def _validate_ticker_target_percent(target_pct_of_account: float) -> None:
    if not math.isfinite(target_pct_of_account):
        raise ValueError("Ticker target percent must be a finite number.")
    if target_pct_of_account < 0 or target_pct_of_account > 1:
        raise ValueError("Ticker target percent must be between 0 and 1.")


def _normalize_ticker_symbol(raw: str) -> str:
    return normalize_ticker_symbol(raw)
