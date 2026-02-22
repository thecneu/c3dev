from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

OwnerName = Literal["me", "wife"]
AccountType = Literal["tax", "trad", "roth"]


class ImportedHoldingRow(BaseModel):
    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    ticker: str = Field(min_length=1)
    taxShares: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    tradShares: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    rothShares: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    taxCash: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    tradCash: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    rothCash: float | None = Field(default=None, ge=0, allow_inf_nan=False)


class ImportOwnerRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    owner: OwnerName
    sourceFileName: str = Field(min_length=1)
    importedAtIso: datetime
    rows: list[ImportedHoldingRow] = Field(min_length=1)


class ImportPreviewAccountBreakdownResponse(BaseModel):
    accountType: AccountType
    rowCount: int
    totalReportedValue: float
    cashTotalDollar: float
    nonCashTotalDollar: float


class ImportPreviewSummaryResponse(BaseModel):
    owner: OwnerName
    parsedRowCount: int
    uniqueTickerCount: int
    currentDbRowsToReplace: int
    currentDbRowsByAccount: dict[AccountType, int]
    accountBreakdown: list[ImportPreviewAccountBreakdownResponse]


class ImportPreviewResponse(BaseModel):
    summary: ImportPreviewSummaryResponse
    sampleRows: list[ImportedHoldingRow]


class PortfolioTableRowResponse(BaseModel):
    ticker: str
    amount: float | None
    totalDollar: float
    percentOfPortfolio: float
    isCash: bool


class PortfolioTableResponse(BaseModel):
    owner: OwnerName
    type: AccountType
    title: str
    rows: list[PortfolioTableRowResponse]
    portfolioTotalDollar: float
    cashTotalDollar: float


class CashSummaryRowResponse(BaseModel):
    owner: OwnerName
    type: AccountType
    title: str
    cashTotalDollar: float
    portfolioTotalDollar: float


class PortfolioViewResponse(BaseModel):
    cashSummary: list[CashSummaryRowResponse]
    tables: list[PortfolioTableResponse]


class PriceItemResponse(BaseModel):
    symbol: str
    price: float | None
    asOfIso: str | None
    source: Literal["live", "stale", "error"]
    error: str | None = None


class PricesResponse(BaseModel):
    prices: list[PriceItemResponse]
