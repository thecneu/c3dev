from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Query

from ..dependencies import price_service
from ..errors import DomainValidationError
from ..models import PricesResponse

MAX_PRICE_SYMBOLS_PER_REQUEST = 50

router = APIRouter(prefix="/api")


@router.get("/prices", response_model=PricesResponse)
async def get_prices(
    symbols: Annotated[str, Query(description="Comma-separated ticker symbols.")] = "",
) -> PricesResponse:
    symbol_list = [symbol for symbol in symbols.split(",") if symbol.strip()]
    if len(symbol_list) > MAX_PRICE_SYMBOLS_PER_REQUEST:
        raise DomainValidationError(
            f"Price requests are limited to {MAX_PRICE_SYMBOLS_PER_REQUEST} symbols."
        )

    return PricesResponse(prices=await price_service.get_prices(symbol_list))
