from __future__ import annotations

from ..db import get_connection
from ..models import (
    ThemeGroupOptionResponse,
    ThemeOptionResponse,
    TickerTaxonomyItemResponse,
    TickerTaxonomyResponse,
)
from .shared import (
    BUCKETS,
    SEED_THEME_NAMES,
    SYSTEM_THEME_NAMES,
    _normalize_ticker_symbol,
    _read_asset_type,
    _read_strategy_bucket,
)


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

    return TickerTaxonomyResponse(
        tickers=[_build_ticker_taxonomy_item_response(row) for row in rows if _has_symbol(row)],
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

    return _build_ticker_taxonomy_item_response(row)


def _has_symbol(row: object) -> bool:
    return _normalize_ticker_symbol(str(row["symbol"])) != ""


def _build_ticker_taxonomy_item_response(row: object) -> TickerTaxonomyItemResponse:
    symbol = _normalize_ticker_symbol(str(row["symbol"]))
    return TickerTaxonomyItemResponse(
        ticker=symbol,
        isCash=str(row["ticker_type"]) == "cash" or symbol == "CASH",
        assetType=_read_asset_type(row["asset_type"]),
        strategyBucket=_read_strategy_bucket(row["bucket_name"]),
        themeId=int(row["theme_id"]) if row["theme_id"] is not None else None,
        themeName=str(row["theme_name"]) if row["theme_name"] is not None else None,
        groupId=int(row["group_id"]) if row["group_id"] is not None else None,
        groupName=str(row["group_name"]) if row["group_name"] is not None else None,
    )
