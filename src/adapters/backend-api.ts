import { type OwnerId } from '@/lib/model'
import { type CashSummaryRow, type PortfolioTable } from '@/lib/tables'

const DEFAULT_API_BASE_URL = 'http://localhost:8000'
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, '')

export interface PortfolioViewData {
  cashSummary: CashSummaryRow[]
  tables: PortfolioTable[]
}

export interface PriceItem {
  symbol: string
  price: number | null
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
  sampleRows: Array<{
    ticker: string
    taxShares: number | null
    tradShares: number | null
    rothShares: number | null
    taxCash: number | null
    tradCash: number | null
    rothCash: number | null
  }>
}

interface PricesResponse {
  prices: PriceItem[]
}

export async function fetchPortfolioView(): Promise<PortfolioViewData> {
  return fetchJson<PortfolioViewData>('/api/portfolio-view')
}

export async function previewOwnerImport(
  payload: ImportOwnerPayload,
): Promise<ImportPreviewResponse> {
  return fetchJson<ImportPreviewResponse>('/api/import-owner/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function importOwnerRows(payload: ImportOwnerPayload): Promise<PortfolioViewData> {
  return fetchJson<PortfolioViewData>('/api/import-owner', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function fetchPrices(symbols: string[]): Promise<Record<string, PriceItem>> {
  const normalized = [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()))].filter(Boolean)
  if (normalized.length === 0) {
    return {}
  }

  const params = new URLSearchParams({ symbols: normalized.join(',') })
  const response = await fetchJson<PricesResponse>(`/api/prices?${params.toString()}`)
  return response.prices.reduce<Record<string, PriceItem>>((map, item) => {
    map[item.symbol] = item
    return map
  }, {})
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (!headers.has('Content-Type')) {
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

  return (await response.json()) as T
}
