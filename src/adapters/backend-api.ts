import { type OwnerId } from '@/lib/model'
import { type PortfolioPosition } from '@/lib/portfolio-view'
import {
  type StrategyBucket,
  type TaxonomyAssetType,
  type ThemeOption,
  type TickerTaxonomyItem,
} from '@/lib/taxonomy'

const DEFAULT_API_BASE_URL = 'http://localhost:8000'
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, '')
const ACCOUNT_TYPES = ['tax', 'trad', 'roth'] as const

export interface PortfolioViewData {
  positions: PortfolioPosition[]
}

export interface PriceItem {
  symbol: string
  price: number | null
  dayChangePercent: number | null
  asOfIso: string | null
  source: 'live' | 'stale' | 'error'
  error: string | null
}

export interface ImportOwnerPayload {
  owner: OwnerId
  sourceFileName: string
  importedAtIso: string
  rows: BackendImportedHoldingRow[]
}

export interface BackendImportedHoldingRow {
  ticker: string
  taxShares: number | null
  tradShares: number | null
  rothShares: number | null
  taxCash: number | null
  tradCash: number | null
  rothCash: number | null
}

export interface ImportPreviewAccountBreakdown {
  accountType: 'tax' | 'trad' | 'roth'
  rowCount: number
  totalReportedValue: number
  cashTotalDollar: number
  nonCashTotalDollar: number
}

export interface ImportPreviewSummary {
  owner: OwnerId
  parsedRowCount: number
  uniqueTickerCount: number
  currentDbRowsToReplace: number
  currentDbRowsByAccount: Record<'tax' | 'trad' | 'roth', number>
  accountBreakdown: ImportPreviewAccountBreakdown[]
}

export interface ImportPreviewResponse {
  summary: ImportPreviewSummary
  sampleRows: BackendImportedHoldingRow[]
}

export interface TickerTaxonomyData {
  tickers: TickerTaxonomyItem[]
  buckets: StrategyBucket[]
  themes: ThemeOption[]
}

export interface UpdateTickerTaxonomyPayload {
  assetType: TaxonomyAssetType | null
  strategyBucket: StrategyBucket | null
  themeId: number | null
}

interface PricesResponse {
  prices: PriceItem[]
}

export async function fetchPortfolioView(): Promise<PortfolioViewData> {
  const raw = await fetchJson('/api/portfolio-view')
  return parsePortfolioViewData(raw)
}

export async function previewOwnerImport(
  payload: ImportOwnerPayload,
): Promise<ImportPreviewResponse> {
  const raw = await fetchJson('/api/import-owner/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return parseImportPreviewResponse(raw)
}

export async function importOwnerRows(payload: ImportOwnerPayload): Promise<PortfolioViewData> {
  const raw = await fetchJson('/api/import-owner', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return parsePortfolioViewData(raw)
}

export async function fetchPrices(symbols: string[]): Promise<Record<string, PriceItem>> {
  const normalized = [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()))].filter(Boolean)
  if (normalized.length === 0) {
    return {}
  }

  const params = new URLSearchParams({ symbols: normalized.join(',') })
  const response = parsePricesResponse(await fetchJson(`/api/prices?${params.toString()}`))
  return response.prices.reduce<Record<string, PriceItem>>((map, item) => {
    map[item.symbol] = item
    return map
  }, {})
}

export async function fetchTickerTaxonomy(): Promise<TickerTaxonomyData> {
  return parseTickerTaxonomyData(await fetchJson('/api/ticker-taxonomy'))
}

export async function updateTickerTaxonomy(
  ticker: string,
  payload: UpdateTickerTaxonomyPayload,
): Promise<TickerTaxonomyItem> {
  return parseTickerTaxonomyItem(
    await fetchJson(`/api/ticker-taxonomy/${encodeURIComponent(ticker)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  )
}

export async function createTheme(name: string): Promise<ThemeOption> {
  return parseThemeOption(
    await fetchJson('/api/themes', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  )
}

export async function renameTheme(themeId: number, name: string): Promise<ThemeOption> {
  return parseThemeOption(
    await fetchJson(`/api/themes/${themeId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  )
}

export async function deleteTheme(themeId: number): Promise<void> {
  await fetchJson(`/api/themes/${themeId}`, {
    method: 'DELETE',
  })
}

async function fetchJson(path: string, init?: RequestInit): Promise<unknown> {
  const headers = new Headers(init?.headers)
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers,
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || `API request failed (${response.status}).`)
  }

  return response.json() as Promise<unknown>
}

function parsePortfolioViewData(raw: unknown): PortfolioViewData {
  const record = readRecord(raw, 'portfolio view response')
  const positions = readArray(record.positions, 'positions').map(parsePortfolioPosition)
  return { positions }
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

function parsePricesResponse(raw: unknown): PricesResponse {
  const record = readRecord(raw, 'prices response')
  const prices = readArray(record.prices, 'prices').map(parsePriceItem)
  return { prices }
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

function parseImportPreviewResponse(raw: unknown): ImportPreviewResponse {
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

  return {
    summary,
    sampleRows,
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

function parseTickerTaxonomyData(raw: unknown): TickerTaxonomyData {
  const record = readRecord(raw, 'ticker taxonomy response')
  const tickers = readArray(record.tickers, 'tickerTaxonomy.tickers').map(parseTickerTaxonomyItem)
  const buckets = readArray(record.buckets, 'tickerTaxonomy.buckets').map(readStrategyBucket)
  const themes = readArray(record.themes, 'tickerTaxonomy.themes').map(parseThemeOption)

  return {
    tickers,
    buckets,
    themes,
  }
}

function parseTickerTaxonomyItem(raw: unknown): TickerTaxonomyItem {
  const record = readRecord(raw, 'ticker taxonomy item')
  return {
    ticker: readString(record.ticker, 'tickerTaxonomyItem.ticker'),
    isCash: readBoolean(record.isCash, 'tickerTaxonomyItem.isCash'),
    assetType: readTaxonomyAssetTypeOrNull(record.assetType),
    strategyBucket: readStrategyBucketOrNull(record.strategyBucket),
    themeId: readPositiveNumberOrNull(record.themeId, 'tickerTaxonomyItem.themeId'),
    themeName: readStringOrNull(record.themeName, 'tickerTaxonomyItem.themeName'),
  }
}

function parseThemeOption(raw: unknown): ThemeOption {
  const record = readRecord(raw, 'theme option')
  return {
    id: readPositiveNumber(record.id, 'theme.id'),
    name: readString(record.name, 'theme.name'),
    isSystem: readBoolean(record.isSystem, 'theme.isSystem'),
  }
}

function readRecord(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid ${field} format.`)
  }
  return value as Record<string, unknown>
}

function readArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}

function readOwnerId(value: unknown): OwnerId {
  if (value === 'me' || value === 'wife') {
    return value
  }
  throw new Error('Invalid owner value.')
}

function readAccountType(value: unknown): 'tax' | 'trad' | 'roth' {
  if (ACCOUNT_TYPES.includes(value as (typeof ACCOUNT_TYPES)[number])) {
    return value as 'tax' | 'trad' | 'roth'
  }
  throw new Error('Invalid accountType value.')
}

function readPriceSource(value: unknown): 'live' | 'stale' | 'error' {
  if (value === 'live' || value === 'stale' || value === 'error') {
    return value
  }
  throw new Error('Invalid price source value.')
}

function readTaxonomyAssetTypeOrNull(value: unknown): TaxonomyAssetType | null {
  if (value === null) {
    return null
  }
  if (value === 'stock' || value === 'etf') {
    return value
  }
  throw new Error('Invalid taxonomy assetType value.')
}

function readStrategyBucketOrNull(value: unknown): StrategyBucket | null {
  if (value === null) {
    return null
  }
  return readStrategyBucket(value)
}

function readStrategyBucket(value: unknown): StrategyBucket {
  if (value === 'core' || value === 'growth') {
    return value
  }
  throw new Error('Invalid strategy bucket value.')
}

function readString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}

function readStringOrNull(value: unknown, field: string): string | null {
  if (value === null) {
    return null
  }
  return readString(value, field)
}

function readNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}

function readNumberOrNull(value: unknown, field: string): number | null {
  if (value === null) {
    return null
  }
  return readNumber(value, field)
}

function readPositiveNumber(value: unknown, field: string): number {
  const parsed = readNumber(value, field)
  if (parsed <= 0) {
    throw new Error(`Invalid ${field} format.`)
  }
  return parsed
}

function readPositiveNumberOrNull(value: unknown, field: string): number | null {
  if (value === null) {
    return null
  }
  return readPositiveNumber(value, field)
}

function readBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}
