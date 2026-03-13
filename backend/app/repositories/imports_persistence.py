from __future__ import annotations

from ..db import get_connection
from ..models import ImportOwnerRequest
from ..seed import save_owner_seed
from .imports_parsing import build_import_entries, count_import_entries
from .shared import ACCOUNT_TYPE_ORDER, _ensure_owner, _ensure_owner_portfolios, _ensure_ticker


def save_owner_import(payload: ImportOwnerRequest, *, update_seed: bool = True) -> None:
    with get_connection() as connection:
        owner_id = _ensure_owner(connection, payload.owner)
        portfolio_ids = _ensure_owner_portfolios(connection, owner_id)
        import_entries = build_import_entries(payload.rows)
        if count_import_entries(import_entries) == 0:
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
                        cash_dollar,
                        target_pct_of_node
                    ) VALUES (?, ?, ?, ?, NULL)
                    ON CONFLICT(portfolio_id, ticker_id)
                    DO UPDATE SET
                        shares = excluded.shares,
                        cash_dollar = excluded.cash_dollar
                    """,
                    (
                        portfolio_ids[account],
                        ticker_id,
                        entry.shares,
                        entry.cash_dollar,
                    ),
                )

    if update_seed:
        save_owner_seed(payload)
