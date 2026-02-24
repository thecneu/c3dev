from __future__ import annotations

import re

EXCHANGE_PREFIX_PATTERN = re.compile(r"^[A-Z][A-Z0-9._-]*:")


def normalize_ticker_symbol(raw: str) -> str:
    symbol = raw.strip().upper()
    while symbol:
        prefix_match = EXCHANGE_PREFIX_PATTERN.match(symbol)
        if prefix_match is None:
            break
        symbol = symbol[prefix_match.end() :].strip()
    return symbol
