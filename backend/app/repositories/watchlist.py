from __future__ import annotations

import sqlite3
from datetime import UTC, datetime

from ..db import get_connection
from ..models import CreateWatchlistItemRequest, UpdateWatchlistItemRequest, WatchlistItemResponse
from .shared import _normalize_ticker_symbol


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


def _build_watchlist_item_response(row: sqlite3.Row) -> WatchlistItemResponse:
    return WatchlistItemResponse(
        id=int(row["id"]),
        ticker=str(row["ticker"]),
        themeId=int(row["theme_id"]) if row["theme_id"] is not None else None,
        themeName=str(row["theme_name"]) if row["theme_name"] is not None else None,
        groupId=int(row["group_id"]) if row["group_id"] is not None else None,
        groupName=str(row["group_name"]) if row["group_name"] is not None else None,
    )
