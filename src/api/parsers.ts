import { type PortfolioPosition } from '@/lib/portfolio-view'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import {
  type BackendImportedHoldingRow,
  type ImportPreviewAccountBreakdown,
  type ImportPreviewResponse,
  type ImportPreviewSummary,
  type PortfolioSliceTarget,
  type PortfolioTargetsData,
  type PortfolioViewData,
  type PriceItem,
  type StaleTickerTargetPreviewItem,
  type TickerTargetItem,
  type TickerTargetsData,
  type TickerTaxonomyData,
  type WatchlistItem,
  type WatchlistItemsData,
} from './types'
import {
  readAccountType,
  readArray,
  readBoolean,
  readNumber,
  readNumberOrNull,
  readOwnerId,
  readPositiveNumber,
  readPositiveNumberOrNull,
  readPriceSource,
  readRecord,
  readStrategyBucket,
  readStrategyBucketOrNull,
  readString,
  readStringOrNull,
  readTaxonomyAssetTypeOrNull,
} from './readers'

type PricesResponse = {
  prices: PriceItem[]
}

export function parsePortfolioViewData(raw: unknown): PortfolioViewData {
  const record = readRecord(raw, 'portfolio view response')
  const positions = readArray(record.positions, 'positions').map(parsePortfolioPosition)
  return { positions }
}

export function parsePricesResponse(raw: unknown): PricesResponse {
  const record = readRecord(raw, 'prices response')
  const prices = readArray(record.prices, 'prices').map(parsePriceItem)
  return { prices }
}

export function parseImportPreviewResponse(raw: unknown): ImportPreviewResponse {
  const record = readRecord(raw, 'preview response')
  const summaryRecord = readRecord(record.summary, 'preview summary')
  const accountBreakdown = readArray(summaryRecord.accountBreakdown, 'summary.accountBreakdown').map(
    parseImportPreviewAccountBreakdown,
  )

  const summary: ImportPreviewSummary = {
    owner: readOwnerId(summaryRecord.owner),
    parsedRowCount: readNumber(summaryRecord.parsedRowCount, 'summary.parsedRowCount'),
    uniqueTickerCount: readNumber(summaryRecord.uniqueTickerCount, 'summary.uniqueTickerCount'),
    currentDbRowsToReplace: readNumber(summaryRecord.currentDbRowsToReplace, 'summary.currentDbRowsToReplace'),
    currentDbRowsByAccount: parseCurrentDbRowsByAccount(summaryRecord.currentDbRowsByAccount),
    accountBreakdown,
  }

  const sampleRows = readArray(record.sampleRows, 'preview.sampleRows').map(parseImportedHoldingRow)
  const staleTickerTargets = readArray(record.staleTickerTargets, 'preview.staleTickerTargets').map(
    parseStaleTickerTargetPreviewItem,
  )

  return {
    summary,
    sampleRows,
    staleTickerTargets,
  }
}

export function parseTickerTaxonomyData(raw: unknown): TickerTaxonomyData {
  const record = readRecord(raw, 'ticker taxonomy response')
  const tickers = readArray(record.tickers, 'tickerTaxonomy.tickers').map(parseTickerTaxonomyItem)
  const buckets = readArray(record.buckets, 'tickerTaxonomy.buckets').map(readStrategyBucket)
  const themes = readArray(record.themes, 'tickerTaxonomy.themes').map(parseThemeOption)
  const groups = readArray(record.groups, 'tickerTaxonomy.groups').map(parseThemeGroupOption)

  return {
    tickers,
    buckets,
    themes,
    groups,
  }
}

export function parseWatchlistItemsData(raw: unknown): WatchlistItemsData {
  const record = readRecord(raw, 'watchlist items response')
  const items = readArray(record.items, 'watchlist.items').map(parseWatchlistItem)
  return { items }
}

export function parsePortfolioTargetsData(raw: unknown): PortfolioTargetsData {
  const record = readRecord(raw, 'portfolio targets response')
  const targets = readArray(record.targets, 'portfolioTargets.targets').map(parsePortfolioSliceTarget)
  return { targets }
}

export function parseTickerTargetsData(raw: unknown): TickerTargetsData {
  const record = readRecord(raw, 'ticker targets response')
  const targets = readArray(record.targets, 'tickerTargets.targets').map(parseTickerTargetItem)
  return { targets }
}

export function parseTickerTaxonomyItem(raw: unknown): TickerTaxonomyItem {
  const record = readRecord(raw, 'ticker taxonomy item')
  return {
    ticker: readString(record.ticker, 'tickerTaxonomyItem.ticker'),
    isCash: readBoolean(record.isCash, 'tickerTaxonomyItem.isCash'),
    assetType: readTaxonomyAssetTypeOrNull(record.assetType),
    strategyBucket: readStrategyBucketOrNull(record.strategyBucket),
    themeId: readPositiveNumberOrNull(record.themeId, 'tickerTaxonomyItem.themeId'),
    themeName: readStringOrNull(record.themeName, 'tickerTaxonomyItem.themeName'),
    groupId: readPositiveNumberOrNull(record.groupId, 'tickerTaxonomyItem.groupId'),
    groupName: readStringOrNull(record.groupName, 'tickerTaxonomyItem.groupName'),
  }
}

export function parseThemeOption(raw: unknown): ThemeOption {
  const record = readRecord(raw, 'theme option')
  return {
    id: readPositiveNumber(record.id, 'theme.id'),
    name: readString(record.name, 'theme.name'),
    isSystem: readBoolean(record.isSystem, 'theme.isSystem'),
  }
}

export function parseThemeGroupOption(raw: unknown): ThemeGroupOption {
  const record = readRecord(raw, 'theme group option')
  return {
    id: readPositiveNumber(record.id, 'themeGroup.id'),
    themeId: readPositiveNumber(record.themeId, 'themeGroup.themeId'),
    name: readString(record.name, 'themeGroup.name'),
  }
}

export function parseWatchlistItem(raw: unknown): WatchlistItem {
  const record = readRecord(raw, 'watchlist item')
  return {
    id: readPositiveNumber(record.id, 'watchlistItem.id'),
    ticker: readString(record.ticker, 'watchlistItem.ticker'),
    themeId: readPositiveNumberOrNull(record.themeId, 'watchlistItem.themeId'),
    themeName: readStringOrNull(record.themeName, 'watchlistItem.themeName'),
    groupId: readPositiveNumberOrNull(record.groupId, 'watchlistItem.groupId'),
    groupName: readStringOrNull(record.groupName, 'watchlistItem.groupName'),
  }
}

export function parsePortfolioSliceTarget(raw: unknown): PortfolioSliceTarget {
  const record = readRecord(raw, 'portfolio slice target')
  return {
    owner: readOwnerId(record.owner),
    accountType: readAccountType(record.accountType),
    cashTargetPct: readNumber(record.cashTargetPct, 'portfolioSliceTarget.cashTargetPct'),
    coreTargetPct: readNumber(record.coreTargetPct, 'portfolioSliceTarget.coreTargetPct'),
    growthTargetPct: readNumber(record.growthTargetPct, 'portfolioSliceTarget.growthTargetPct'),
  }
}

export function parseTickerTargetItem(raw: unknown): TickerTargetItem {
  const record = readRecord(raw, 'ticker target item')
  return {
    owner: readOwnerId(record.owner),
    accountType: readAccountType(record.accountType),
    ticker: readString(record.ticker, 'tickerTargetItem.ticker'),
    targetPctOfAccount: readNumber(record.targetPctOfAccount, 'tickerTargetItem.targetPctOfAccount'),
  }
}

function parsePortfolioPosition(raw: unknown): PortfolioPosition {
  const record = readRecord(raw, 'position')
  return {
    owner: readOwnerId(record.owner),
    accountType: readAccountType(record.accountType),
    ticker: readString(record.ticker, 'position.ticker'),
    shares: readNumberOrNull(record.shares, 'position.shares'),
    cashDollar: readNumberOrNull(record.cashDollar, 'position.cashDollar'),
    isCash: readBoolean(record.isCash, 'position.isCash'),
  }
}

function parsePriceItem(raw: unknown): PriceItem {
  const record = readRecord(raw, 'price item')
  return {
    symbol: readString(record.symbol, 'price.symbol'),
    price: readNumberOrNull(record.price, 'price.price'),
    dayChangePercent: readNumberOrNull(record.dayChangePercent, 'price.dayChangePercent'),
    asOfIso: readStringOrNull(record.asOfIso, 'price.asOfIso'),
    source: readPriceSource(record.source),
    error: readStringOrNull(record.error, 'price.error'),
  }
}

function parseImportPreviewAccountBreakdown(raw: unknown): ImportPreviewAccountBreakdown {
  const record = readRecord(raw, 'account breakdown')
  return {
    accountType: readAccountType(record.accountType),
    rowCount: readNumber(record.rowCount, 'accountBreakdown.rowCount'),
    totalReportedValue: readNumber(record.totalReportedValue, 'accountBreakdown.totalReportedValue'),
    cashTotalDollar: readNumber(record.cashTotalDollar, 'accountBreakdown.cashTotalDollar'),
    nonCashTotalDollar: readNumber(record.nonCashTotalDollar, 'accountBreakdown.nonCashTotalDollar'),
  }
}

function parseCurrentDbRowsByAccount(raw: unknown): Record<'tax' | 'trad' | 'roth', number> {
  const record = readRecord(raw, 'currentDbRowsByAccount')
  return {
    tax: readNumber(record.tax, 'currentDbRowsByAccount.tax'),
    trad: readNumber(record.trad, 'currentDbRowsByAccount.trad'),
    roth: readNumber(record.roth, 'currentDbRowsByAccount.roth'),
  }
}

function parseImportedHoldingRow(raw: unknown): BackendImportedHoldingRow {
  const record = readRecord(raw, 'sample row')
  return {
    ticker: readString(record.ticker, 'sampleRow.ticker'),
    taxShares: readNumberOrNull(record.taxShares, 'sampleRow.taxShares'),
    tradShares: readNumberOrNull(record.tradShares, 'sampleRow.tradShares'),
    rothShares: readNumberOrNull(record.rothShares, 'sampleRow.rothShares'),
    taxCash: readNumberOrNull(record.taxCash, 'sampleRow.taxCash'),
    tradCash: readNumberOrNull(record.tradCash, 'sampleRow.tradCash'),
    rothCash: readNumberOrNull(record.rothCash, 'sampleRow.rothCash'),
  }
}

function parseStaleTickerTargetPreviewItem(raw: unknown): StaleTickerTargetPreviewItem {
  const record = readRecord(raw, 'stale ticker target preview item')
  return {
    accountType: readAccountType(record.accountType),
    ticker: readString(record.ticker, 'staleTickerTarget.ticker'),
    targetPctOfAccount: readNumber(record.targetPctOfAccount, 'staleTickerTarget.targetPctOfAccount'),
  }
}
