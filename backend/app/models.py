from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

OwnerName = Literal["me", "wife"]
AccountType = Literal["tax", "trad", "roth"]
AssetType = Literal["stock", "etf"]
StrategyBucket = Literal["core", "growth"]


class ImportedHoldingRow(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    ticker: str = Field(min_length=1)
    taxShares: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    tradShares: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    rothShares: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    taxCash: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    tradCash: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    rothCash: float | None = Field(default=None, ge=0, allow_inf_nan=False)


class ImportOwnerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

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


class StaleTickerTargetPreviewItemResponse(BaseModel):
    accountType: AccountType
    ticker: str
    targetPctOfAccount: float = Field(ge=0, le=1, allow_inf_nan=False)


class ImportPreviewResponse(BaseModel):
    summary: ImportPreviewSummaryResponse
    sampleRows: list[ImportedHoldingRow]
    staleTickerTargets: list[StaleTickerTargetPreviewItemResponse]


class PortfolioPositionResponse(BaseModel):
    owner: OwnerName
    accountType: AccountType
    ticker: str
    shares: float | None
    cashDollar: float | None
    isCash: bool


class PortfolioViewResponse(BaseModel):
    positions: list[PortfolioPositionResponse]


class ThemeOptionResponse(BaseModel):
    id: int
    name: str
    isSystem: bool


class ThemeGroupOptionResponse(BaseModel):
    id: int
    themeId: int
    name: str


class WatchlistItemResponse(BaseModel):
    id: int
    ticker: str
    themeId: int | None
    themeName: str | None
    groupId: int | None
    groupName: str | None


class WatchlistItemsResponse(BaseModel):
    items: list[WatchlistItemResponse]


class TickerTaxonomyItemResponse(BaseModel):
    ticker: str
    isCash: bool
    assetType: AssetType | None
    strategyBucket: StrategyBucket | None
    themeId: int | None
    themeName: str | None
    groupId: int | None
    groupName: str | None


class TickerTaxonomyResponse(BaseModel):
    tickers: list[TickerTaxonomyItemResponse]
    buckets: list[StrategyBucket]
    themes: list[ThemeOptionResponse]
    groups: list[ThemeGroupOptionResponse]


class PortfolioTargetItemResponse(BaseModel):
    owner: OwnerName
    accountType: AccountType
    cashTargetPct: float = Field(ge=0, le=1, allow_inf_nan=False)
    coreTargetPct: float = Field(ge=0, le=1, allow_inf_nan=False)
    growthTargetPct: float = Field(ge=0, le=1, allow_inf_nan=False)


class PortfolioTargetsResponse(BaseModel):
    targets: list[PortfolioTargetItemResponse]


class TickerTargetItemResponse(BaseModel):
    owner: OwnerName
    accountType: AccountType
    ticker: str
    targetPctOfAccount: float = Field(ge=0, le=1, allow_inf_nan=False)


class TickerTargetsResponse(BaseModel):
    targets: list[TickerTargetItemResponse]


class UpdateTickerTaxonomyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    assetType: AssetType | None = None
    strategyBucket: StrategyBucket | None = None
    themeId: int | None = Field(default=None, ge=1)
    groupId: int | None = Field(default=None, ge=1)


class UpsertPortfolioTargetRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    cashTargetPct: float = Field(ge=0, le=1, allow_inf_nan=False)
    coreTargetPct: float = Field(ge=0, le=1, allow_inf_nan=False)
    growthTargetPct: float = Field(ge=0, le=1, allow_inf_nan=False)


class UpsertTickerTargetRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    targetPctOfAccount: float = Field(ge=0, le=1, allow_inf_nan=False)


class UpsertTickerTargetItemRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    ticker: str = Field(min_length=1)
    targetPctOfAccount: float = Field(ge=0, le=1, allow_inf_nan=False)


class UpsertTickerTargetsBatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    targets: list[UpsertTickerTargetItemRequest] = Field(min_length=1)


class ThemeUpsertRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1)


class CreateWatchlistItemRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    ticker: str = Field(min_length=1)


class UpdateWatchlistItemRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    themeId: int | None = Field(default=None, ge=1)
    groupId: int | None = Field(default=None, ge=1)


class PriceItemResponse(BaseModel):
    symbol: str
    price: float | None
    dayChangePercent: float | None = None
    asOfIso: str | None
    source: Literal["live", "stale", "error"]
    error: str | None = None


class PricesResponse(BaseModel):
    prices: list[PriceItemResponse]
