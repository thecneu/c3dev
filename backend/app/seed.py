from __future__ import annotations

import json
from pathlib import Path

from pydantic import ValidationError

from .models import ImportOwnerRequest, OwnerName

BASE_DIR = Path(__file__).resolve().parent.parent
SEED_PATH = BASE_DIR / ".seed" / "latest-imports.json"
OWNER_ORDER: tuple[OwnerName, ...] = ("me", "wife")


def seed_file_exists() -> bool:
    return SEED_PATH.exists()


def save_owner_seed(payload: ImportOwnerRequest) -> None:
    data = _load_seed_json()
    owners = data.get("owners")
    if not isinstance(owners, dict):
        owners = {}
        data["owners"] = owners

    owners[payload.owner] = {
        "owner": payload.owner,
        "sourceFileName": payload.sourceFileName,
        "importedAtIso": payload.importedAtIso.isoformat(),
        "rows": [_normalize_row_dump(row.model_dump(mode="json")) for row in payload.rows],
    }

    _save_seed_json(data)


def load_seed_payloads() -> list[ImportOwnerRequest]:
    data = _load_seed_json()
    owners = data.get("owners")
    if not isinstance(owners, dict):
        return []

    payloads: list[ImportOwnerRequest] = []
    for owner in OWNER_ORDER:
        raw_payload = owners.get(owner)
        if raw_payload is None:
            continue

        try:
            payload = ImportOwnerRequest.model_validate(raw_payload)
        except ValidationError:
            continue

        for row in payload.rows:
            row.ticker = _normalize_ticker_symbol(row.ticker)

        payloads.append(payload)

    return payloads


def _load_seed_json() -> dict[str, object]:
    if not SEED_PATH.exists():
        return {}

    try:
        raw = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}

    if not isinstance(raw, dict):
        return {}

    return raw


def _save_seed_json(data: dict[str, object]) -> None:
    SEED_PATH.parent.mkdir(parents=True, exist_ok=True)
    temp_path = SEED_PATH.with_suffix(".tmp")
    temp_path.write_text(json.dumps(data, indent=2, sort_keys=True), encoding="utf-8")
    temp_path.replace(SEED_PATH)


def _normalize_row_dump(row: dict[str, object]) -> dict[str, object]:
    normalized = {**row}
    ticker = normalized.get("ticker")
    if isinstance(ticker, str):
        normalized["ticker"] = _normalize_ticker_symbol(ticker)
    return normalized


def _normalize_ticker_symbol(raw: str) -> str:
    symbol = raw.strip().upper()
    while symbol.startswith("BATS:"):
        symbol = symbol.removeprefix("BATS:").strip()
    return symbol
