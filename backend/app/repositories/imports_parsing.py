from __future__ import annotations

import math

from ..models import AccountType, ImportedHoldingRow
from .shared import (
    ACCOUNT_TYPE_ORDER,
    ImportEntry,
    _dollar_for_account,
    _normalize_ticker_symbol,
    _shares_for_account,
)


def build_import_entries(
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
        symbol = _normalize_ticker_symbol(row.ticker)
        if not symbol:
            continue

        is_cash = symbol == "CASH"
        for account in ACCOUNT_TYPE_ORDER:
            shares_value = _shares_for_account(row, account)
            dollar_value = _dollar_for_account(row, account)

            if shares_value is not None and not math.isfinite(shares_value):
                raise ValueError(f"Non-finite shares for symbol '{symbol}' in account '{account}'.")
            if dollar_value is not None and not math.isfinite(dollar_value):
                raise ValueError(
                    f"Non-finite reported value for symbol '{symbol}' in account '{account}'."
                )

            reported_value = (
                float(dollar_value) if dollar_value is not None and dollar_value > 0 else 0.0
            )

            if is_cash:
                if dollar_value is None or dollar_value <= 0:
                    continue
                entry = ImportEntry(
                    symbol=symbol,
                    shares=0.0,
                    cash_dollar=float(dollar_value),
                    reported_value=reported_value,
                )
            else:
                if shares_value is None or shares_value <= 0:
                    continue
                entry = ImportEntry(
                    symbol=symbol,
                    shares=float(shares_value),
                    cash_dollar=None,
                    reported_value=reported_value,
                )

            if symbol in seen_symbols_by_account[account]:
                duplicate_symbols_by_account[account].add(symbol)
            seen_symbols_by_account[account].add(symbol)
            by_account[account][symbol] = entry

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


def count_import_entries(
    by_account: dict[AccountType, dict[str, ImportEntry]],
) -> int:
    return sum(len(entries) for entries in by_account.values())
