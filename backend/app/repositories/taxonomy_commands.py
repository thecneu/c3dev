from __future__ import annotations

import sqlite3

from ..db import get_connection
from ..models import (
    ThemeGroupOptionResponse,
    ThemeOptionResponse,
    TickerTaxonomyItemResponse,
    UpdateTickerTaxonomyRequest,
)
from .shared import (
    BUCKETS,
    _normalize_theme_name,
    _normalize_ticker_symbol,
    _validate_taxonomy_combination,
)
from .taxonomy_queries import fetch_ticker_taxonomy_item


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
            SELECT id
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
        id=int(cursor.lastrowid), themeId=theme_id, name=normalized_name
    )


def rename_theme_group(group_id: int, name: str) -> ThemeGroupOptionResponse:
    normalized_name = _normalize_theme_name(name)
    if not normalized_name:
        raise ValueError("Group name is required.")

    with get_connection() as connection:
        group_row = connection.execute(
            """
            SELECT id, theme_id
            FROM theme_groups
            WHERE id = ?
            """,
            (group_id,),
        ).fetchone()
        if group_row is None:
            raise ValueError("Group not found.")

        theme_id = int(group_row["theme_id"])
        try:
            connection.execute(
                """
                UPDATE theme_groups
                SET name = ?
                WHERE id = ?
                """,
                (normalized_name, group_id),
            )
        except sqlite3.IntegrityError as exc:
            raise ValueError(f"Group '{normalized_name}' already exists for this theme.") from exc

    return ThemeGroupOptionResponse(id=group_id, themeId=theme_id, name=normalized_name)


def delete_theme_group(group_id: int) -> None:
    with get_connection() as connection:
        group_row = connection.execute(
            """
            SELECT id
            FROM theme_groups
            WHERE id = ?
            """,
            (group_id,),
        ).fetchone()
        if group_row is None:
            raise ValueError("Group not found.")

        connection.execute(
            """
            UPDATE tickers
            SET group_id = NULL
            WHERE group_id = ?
            """,
            (group_id,),
        )
        connection.execute(
            """
            UPDATE watchlist_items
            SET group_id = NULL
            WHERE group_id = ?
            """,
            (group_id,),
        )
        connection.execute("DELETE FROM theme_groups WHERE id = ?", (group_id,))


def rename_theme(theme_id: int, name: str) -> ThemeOptionResponse:
    normalized_name = _normalize_theme_name(name)
    if not normalized_name:
        raise ValueError("Theme name is required.")
    if normalized_name in BUCKETS:
        raise ValueError("Theme name conflicts with static strategy bucket names.")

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
        connection.execute("DELETE FROM categories WHERE id = ?", (theme_id,))
