from __future__ import annotations

import math
import sqlite3
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from .db import get_connection
from .models import (
    AccountType,
    AssetType,
    CreateWatchlistItemRequest,
    ImportedHoldingRow,
    ImportOwnerRequest,
    ImportPreviewAccountBreakdownResponse,
    ImportPreviewResponse,
    ImportPreviewSummaryResponse,
    OwnerName,
    PortfolioPositionResponse,
    PortfolioTargetItemResponse,
    PortfolioViewResponse,
    StrategyBucket,
    ThemeGroupOptionResponse,
    ThemeOptionResponse,
    TickerTargetItemResponse,
    TickerTaxonomyItemResponse,
    TickerTaxonomyResponse,
    UpdateTickerTaxonomyRequest,
    UpdateWatchlistItemRequest,
    UpsertTickerTargetItemRequest,
    WatchlistItemResponse,
)
from .seed import load_seed_payloads, save_owner_seed, seed_file_exists
from .ticker_symbol import normalize_ticker_symbol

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


def save_owner_import(payload: ImportOwnerRequest, *, update_seed: bool = True) -> None:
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


def fetch_import_preview(payload: ImportOwnerRequest) -> ImportPreviewResponse:
    import_entries = _build_import_entries(payload.rows)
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


def ensure_taxonomy_seeds() -> None:
    with get_connection() as connection:
        for bucket in BUCKETS:
            connection.execute(
                """
                INSERT INTO categories (name, level, parent_id, is_system)
                VALUES (?, 'bucket', NULL, 1)
                ON CONFLICT(name) DO UPDATE
                SET level = excluded.level, is_system = excluded.is_system
                """,
                (bucket,),
            )

        for theme_name in SEED_THEME_NAMES:
            is_system = 1 if theme_name in SYSTEM_THEME_NAMES else 0
            connection.execute(
                """
                INSERT INTO categories (name, level, parent_id, is_system)
                VALUES (?, 'theme', NULL, ?)
                ON CONFLICT(name) DO UPDATE
                SET level = excluded.level, is_system = excluded.is_system
                """,
                (theme_name, is_system),
            )


def fetch_ticker_taxonomy() -> TickerTaxonomyResponse:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                t.symbol AS symbol,
                t.type AS ticker_type,
                t.asset_type AS asset_type,
                b.name AS bucket_name,
                th.id AS theme_id,
                th.name AS theme_name,
                tg.id AS group_id,
                tg.name AS group_name
            FROM tickers t
            LEFT JOIN categories b ON b.id = t.bucket_id
            LEFT JOIN categories th ON th.id = t.theme_id
            LEFT JOIN theme_groups tg ON tg.id = t.group_id
            ORDER BY t.symbol ASC
            """
        ).fetchall()

        themes = connection.execute(
            """
            SELECT id, name, is_system
            FROM categories
            WHERE level = 'theme'
            ORDER BY is_system DESC, name ASC
            """
        ).fetchall()

        groups = connection.execute(
            """
            SELECT id, theme_id, name
            FROM theme_groups
            ORDER BY theme_id ASC, name ASC
            """
        ).fetchall()

    tickers: list[TickerTaxonomyItemResponse] = []
    for row in rows:
        symbol = normalize_ticker_symbol(str(row["symbol"]))
        if not symbol:
            continue
        tickers.append(
            TickerTaxonomyItemResponse(
                ticker=symbol,
                isCash=str(row["ticker_type"]) == "cash" or symbol == "CASH",
                assetType=_read_asset_type(row["asset_type"]),
                strategyBucket=_read_strategy_bucket(row["bucket_name"]),
                themeId=int(row["theme_id"]) if row["theme_id"] is not None else None,
                themeName=str(row["theme_name"]) if row["theme_name"] is not None else None,
                groupId=int(row["group_id"]) if row["group_id"] is not None else None,
                groupName=str(row["group_name"]) if row["group_name"] is not None else None,
            )
        )

    return TickerTaxonomyResponse(
        tickers=tickers,
        buckets=list(BUCKETS),
        themes=[
            ThemeOptionResponse(
                id=int(row["id"]),
                name=str(row["name"]),
                isSystem=bool(int(row["is_system"])),
            )
            for row in themes
        ],
        groups=[
            ThemeGroupOptionResponse(
                id=int(row["id"]),
                themeId=int(row["theme_id"]),
                name=str(row["name"]),
            )
            for row in groups
        ],
    )


def save_ticker_taxonomy(
    symbol: str, payload: UpdateTickerTaxonomyRequest
) -> TickerTaxonomyItemResponse:
    normalized_symbol = _normalize_ticker_symbol(symbol)
    if not normalized_symbol:
        raise ValueError("Ticker symbol is required.")

    with get_connection() as connection:
        ticker_row = connection.execute(
            """
            SELECT id, symbol, type
            FROM tickers
            WHERE symbol = ?
            """,
            (normalized_symbol,),
        ).fetchone()
        if ticker_row is None:
            raise ValueError(f"Ticker '{normalized_symbol}' not found.")

        ticker_id = int(ticker_row["id"])
        ticker_type = str(ticker_row["type"])
        is_cash = ticker_type == "cash" or normalized_symbol == "CASH"
        strategy_bucket = payload.strategyBucket
        if payload.assetType is not None and strategy_bucket is None:
            strategy_bucket = "growth"

        theme_name: str | None = None
        if payload.themeId is not None:
            theme_row = connection.execute(
                """
                SELECT id, name, level
                FROM categories
                WHERE id = ?
                """,
                (payload.themeId,),
            ).fetchone()
            if theme_row is None or str(theme_row["level"]) != "theme":
                raise ValueError("Selected theme does not exist.")
            theme_name = str(theme_row["name"])

        group_id: int | None = None
        group_name: str | None = None
        if payload.groupId is not None:
            group_row = connection.execute(
                """
                SELECT id, theme_id, name
                FROM theme_groups
                WHERE id = ?
                """,
                (payload.groupId,),
            ).fetchone()
            if group_row is None:
                raise ValueError("Selected group does not exist.")
            if payload.themeId is None or int(group_row["theme_id"]) != payload.themeId:
                raise ValueError("Group must belong to the selected theme.")
            group_id = int(group_row["id"])
            group_name = str(group_row["name"])

        _validate_taxonomy_combination(
            is_cash=is_cash,
            asset_type=payload.assetType,
            strategy_bucket=strategy_bucket,
            theme_name=theme_name,
            group_name=group_name,
        )

        bucket_id: int | None = None
        if strategy_bucket is not None:
            bucket_row = connection.execute(
                """
                SELECT id, level
                FROM categories
                WHERE name = ?
                """,
                (strategy_bucket,),
            ).fetchone()
            if bucket_row is None or str(bucket_row["level"]) != "bucket":
                raise ValueError("Selected strategy bucket does not exist.")
            bucket_id = int(bucket_row["id"])

        connection.execute(
            """
            UPDATE tickers
            SET
                asset_type = ?,
                bucket_id = ?,
                theme_id = ?,
                group_id = ?
            WHERE id = ?
            """,
            (
                payload.assetType,
                bucket_id,
                payload.themeId,
                group_id,
                ticker_id,
            ),
        )

    return fetch_ticker_taxonomy_item(normalized_symbol)


def create_theme(name: str) -> ThemeOptionResponse:
    normalized_name = _normalize_theme_name(name)
    if not normalized_name:
        raise ValueError("Theme name is required.")
    if normalized_name in BUCKETS:
        raise ValueError("Theme name conflicts with static strategy bucket names.")

    try:
        with get_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO categories (name, level, parent_id, is_system)
                VALUES (?, 'theme', NULL, 0)
                """,
                (normalized_name,),
            )
            theme_id = int(cursor.lastrowid)
    except sqlite3.IntegrityError as exc:
        raise ValueError(f"Theme '{normalized_name}' already exists.") from exc

    return ThemeOptionResponse(id=theme_id, name=normalized_name, isSystem=False)


def create_theme_group(theme_id: int, name: str) -> ThemeGroupOptionResponse:
    normalized_name = _normalize_theme_name(name)
    if not normalized_name:
        raise ValueError("Group name is required.")

    with get_connection() as connection:
        theme_row = connection.execute(
            """
            SELECT id, is_system
            FROM categories
            WHERE id = ? AND level = 'theme'
            """,
            (theme_id,),
        ).fetchone()
        if theme_row is None:
            raise ValueError("Theme not found.")

        try:
            cursor = connection.execute(
                """
                INSERT INTO theme_groups (theme_id, name)
                VALUES (?, ?)
                """,
                (theme_id, normalized_name),
            )
        except sqlite3.IntegrityError as exc:
            raise ValueError(f"Group '{normalized_name}' already exists for this theme.") from exc

    return ThemeGroupOptionResponse(
        id=int(cursor.lastrowid),
        themeId=theme_id,
        name=normalized_name,
    )


def rename_theme(theme_id: int, name: str) -> ThemeOptionResponse:
    normalized_name = _normalize_theme_name(name)
    if not normalized_name:
        raise ValueError("Theme name is required.")
    if normalized_name in BUCKETS:
        raise ValueError("Theme name conflicts with static strategy bucket names.")

    with get_connection() as connection:
        theme_row = connection.execute(
            """
            SELECT id, name, level, is_system
            FROM categories
            WHERE id = ?
            """,
            (theme_id,),
        ).fetchone()
        if theme_row is None or str(theme_row["level"]) != "theme":
            raise ValueError("Theme not found.")
        if int(theme_row["is_system"]) == 1:
            raise ValueError("System themes cannot be renamed.")

        try:
            connection.execute(
                """
                UPDATE categories
                SET name = ?
                WHERE id = ?
                """,
                (normalized_name, theme_id),
            )
        except sqlite3.IntegrityError as exc:
            raise ValueError(f"Theme '{normalized_name}' already exists.") from exc

    return ThemeOptionResponse(id=theme_id, name=normalized_name, isSystem=False)


def delete_theme(theme_id: int) -> None:
    with get_connection() as connection:
        theme_row = connection.execute(
            """
            SELECT id, level, is_system
            FROM categories
            WHERE id = ?
            """,
            (theme_id,),
        ).fetchone()
        if theme_row is None or str(theme_row["level"]) != "theme":
            raise ValueError("Theme not found.")
        if int(theme_row["is_system"]) == 1:
            raise ValueError("System themes cannot be deleted.")

        connection.execute(
            """
            UPDATE tickers
            SET theme_id = NULL, group_id = NULL
            WHERE theme_id = ?
            """,
            (theme_id,),
        )
        connection.execute(
            """
            UPDATE watchlist_items
            SET theme_id = NULL, group_id = NULL
            WHERE theme_id = ?
            """,
            (theme_id,),
        )
        connection.execute(
            "DELETE FROM categories WHERE id = ?",
            (theme_id,),
        )


def fetch_watchlist_items() -> list[WatchlistItemResponse]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                wi.id AS id,
                wi.ticker AS ticker,
                th.id AS theme_id,
                th.name AS theme_name,
                tg.id AS group_id,
                tg.name AS group_name
            FROM watchlist_items wi
            LEFT JOIN categories th ON th.id = wi.theme_id AND th.level = 'theme'
            LEFT JOIN theme_groups tg ON tg.id = wi.group_id
            ORDER BY wi.id ASC
            """
        ).fetchall()

    return [_build_watchlist_item_response(row) for row in rows]


def create_watchlist_item(payload: CreateWatchlistItemRequest) -> WatchlistItemResponse:
    normalized_ticker = _normalize_ticker_symbol(payload.ticker)
    if not normalized_ticker:
        raise ValueError("Ticker symbol is required.")

    created_at_iso = datetime.now(tz=UTC).isoformat()
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO watchlist_items (
                ticker,
                theme_id,
                group_id,
                created_at_iso,
                updated_at_iso
            ) VALUES (?, NULL, NULL, ?, ?)
            """,
            (
                normalized_ticker,
                created_at_iso,
                created_at_iso,
            ),
        )
        item_id = int(cursor.lastrowid)

    return WatchlistItemResponse(
        id=item_id,
        ticker=normalized_ticker,
        themeId=None,
        themeName=None,
        groupId=None,
        groupName=None,
    )


def update_watchlist_item(
    item_id: int, payload: UpdateWatchlistItemRequest
) -> WatchlistItemResponse:
    updated_at_iso = datetime.now(tz=UTC).isoformat()

    with get_connection() as connection:
        existing = connection.execute(
            """
            SELECT id
            FROM watchlist_items
            WHERE id = ?
            """,
            (item_id,),
        ).fetchone()
        if existing is None:
            raise ValueError("Watchlist item not found.")

        if payload.themeId is not None:
            theme_row = connection.execute(
                """
                SELECT id
                FROM categories
                WHERE id = ? AND level = 'theme'
                """,
                (payload.themeId,),
            ).fetchone()
            if theme_row is None:
                raise ValueError("Theme not found.")

        group_id: int | None = None
        if payload.groupId is not None:
            group_row = connection.execute(
                """
                SELECT id, theme_id
                FROM theme_groups
                WHERE id = ?
                """,
                (payload.groupId,),
            ).fetchone()
            if group_row is None:
                raise ValueError("Group not found.")
            if payload.themeId is None or int(group_row["theme_id"]) != payload.themeId:
                raise ValueError("Group must belong to the selected theme.")
            group_id = int(group_row["id"])

        connection.execute(
            """
            UPDATE watchlist_items
            SET theme_id = ?, group_id = ?, updated_at_iso = ?
            WHERE id = ?
            """,
            (payload.themeId, group_id, updated_at_iso, item_id),
        )
        row = connection.execute(
            """
            SELECT
                wi.id AS id,
                wi.ticker AS ticker,
                th.id AS theme_id,
                th.name AS theme_name,
                tg.id AS group_id,
                tg.name AS group_name
            FROM watchlist_items wi
            LEFT JOIN categories th ON th.id = wi.theme_id AND th.level = 'theme'
            LEFT JOIN theme_groups tg ON tg.id = wi.group_id
            WHERE wi.id = ?
            """,
            (item_id,),
        ).fetchone()

    if row is None:
        raise ValueError("Watchlist item not found.")
    return _build_watchlist_item_response(row)


def delete_watchlist_item(item_id: int) -> None:
    with get_connection() as connection:
        existing = connection.execute(
            """
            SELECT id
            FROM watchlist_items
            WHERE id = ?
            """,
            (item_id,),
        ).fetchone()
        if existing is None:
            raise ValueError("Watchlist item not found.")

        connection.execute("DELETE FROM watchlist_items WHERE id = ?", (item_id,))


def fetch_ticker_taxonomy_item(symbol: str) -> TickerTaxonomyItemResponse:
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT
                t.symbol AS symbol,
                t.type AS ticker_type,
                t.asset_type AS asset_type,
                b.name AS bucket_name,
                th.id AS theme_id,
                th.name AS theme_name,
                tg.id AS group_id,
                tg.name AS group_name
            FROM tickers t
            LEFT JOIN categories b ON b.id = t.bucket_id
            LEFT JOIN categories th ON th.id = t.theme_id
            LEFT JOIN theme_groups tg ON tg.id = t.group_id
            WHERE t.symbol = ?
            """,
            (symbol,),
        ).fetchone()
        if row is None:
            raise ValueError(f"Ticker '{symbol}' not found.")

    normalized_symbol = normalize_ticker_symbol(str(row["symbol"]))
    return TickerTaxonomyItemResponse(
        ticker=normalized_symbol,
        isCash=str(row["ticker_type"]) == "cash" or normalized_symbol == "CASH",
        assetType=_read_asset_type(row["asset_type"]),
        strategyBucket=_read_strategy_bucket(row["bucket_name"]),
        themeId=int(row["theme_id"]) if row["theme_id"] is not None else None,
        themeName=str(row["theme_name"]) if row["theme_name"] is not None else None,
        groupId=int(row["group_id"]) if row["group_id"] is not None else None,
        groupName=str(row["group_name"]) if row["group_name"] is not None else None,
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


def _count_import_entries(
    by_account: dict[AccountType, dict[str, ImportEntry]],
) -> int:
    return sum(len(entries) for entries in by_account.values())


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


def _build_watchlist_item_response(row: sqlite3.Row) -> WatchlistItemResponse:
    return WatchlistItemResponse(
        id=int(row["id"]),
        ticker=str(row["ticker"]),
        themeId=int(row["theme_id"]) if row["theme_id"] is not None else None,
        themeName=str(row["theme_name"]) if row["theme_name"] is not None else None,
        groupId=int(row["group_id"]) if row["group_id"] is not None else None,
        groupName=str(row["group_name"]) if row["group_name"] is not None else None,
    )


def _resolve_targetable_ticker_in_portfolio(
    connection: sqlite3.Connection,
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
