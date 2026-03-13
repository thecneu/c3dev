import { type OwnerId } from '@/lib/model'
import { type PortfolioPosition } from '@/lib/portfolio-view'
import {
  type StrategyBucket,
  type TaxonomyAssetType,
  type ThemeGroupOption,
  type ThemeOption,
  type TickerTaxonomyItem,
} from '@/lib/taxonomy'

export type PortfolioViewData = {
  positions: PortfolioPosition[]
}

export type PriceItem = {
  symbol: string
  price: number | null
  dayChangePercent: number | null
  asOfIso: string | null
  source: 'live' | 'stale' | 'error'
  error: string | null
}

export type ImportOwnerPayload = {
  owner: OwnerId
  sourceFileName: string
  importedAtIso: string
  rows: BackendImportedHoldingRow[]
}

export type BackendImportedHoldingRow = {
  ticker: string
  taxShares: number | null
  tradShares: number | null
  rothShares: number | null
  taxCash: number | null
  tradCash: number | null
  rothCash: number | null
}

export type ImportPreviewAccountBreakdown = {
  accountType: 'tax' | 'trad' | 'roth'
  rowCount: number
  totalReportedValue: number
  cashTotalDollar: number
  nonCashTotalDollar: number
}

export type ImportPreviewSummary = {
  owner: OwnerId
  parsedRowCount: number
  uniqueTickerCount: number
  currentDbRowsToReplace: number
  currentDbRowsByAccount: Record<'tax' | 'trad' | 'roth', number>
  accountBreakdown: ImportPreviewAccountBreakdown[]
}

export type StaleTickerTargetPreviewItem = {
  accountType: 'tax' | 'trad' | 'roth'
  ticker: string
  targetPctOfAccount: number
}

export type ImportPreviewResponse = {
  summary: ImportPreviewSummary
  sampleRows: BackendImportedHoldingRow[]
  staleTickerTargets: StaleTickerTargetPreviewItem[]
}

export type TickerTaxonomyData = {
  tickers: TickerTaxonomyItem[]
  buckets: StrategyBucket[]
  themes: ThemeOption[]
  groups: ThemeGroupOption[]
}

export type WatchlistItem = {
  id: number
  ticker: string
  themeId: number | null
  themeName: string | null
  groupId?: number | null
  groupName?: string | null
}

export type WatchlistItemsData = {
  items: WatchlistItem[]
}

export type UpdateTickerTaxonomyPayload = {
  assetType: TaxonomyAssetType | null
  strategyBucket: StrategyBucket | null
  themeId: number | null
  groupId?: number | null
}

export type PortfolioSliceTarget = {
  owner: OwnerId
  accountType: 'tax' | 'trad' | 'roth'
  cashTargetPct: number
  coreTargetPct: number
  growthTargetPct: number
}

export type PortfolioTargetsData = {
  targets: PortfolioSliceTarget[]
}

export type UpsertPortfolioTargetPayload = {
  cashTargetPct: number
  coreTargetPct: number
  growthTargetPct: number
}

export type TickerTargetItem = {
  owner: OwnerId
  accountType: 'tax' | 'trad' | 'roth'
  ticker: string
  targetPctOfAccount: number
}

export type TickerTargetsData = {
  targets: TickerTargetItem[]
}

export type UpsertTickerTargetPayload = {
  targetPctOfAccount: number
}

export type UpsertTickerTargetsBatchPayload = {
  targets: Array<{
    ticker: string
    targetPctOfAccount: number
  }>
}

export type CreateWatchlistItemPayload = {
  ticker: string
}

export type UpdateWatchlistItemPayload = {
  themeId: number | null
  groupId?: number | null
}
