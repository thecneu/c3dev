import { type AccountType, type OwnerId } from './model'

export type PortfolioPosition = {
  owner: OwnerId
  accountType: AccountType
  ticker: string
  shares: number | null
  cashDollar: number | null
  isCash: boolean
}

export type PriceLookupItem = {
  price: number | null
  dayChangePercent: number | null
  source: 'live' | 'stale' | 'error'
}

export type OwnerAccountSummary = {
  accountType: AccountType
  totalDollar: number
  cashTotalDollar: number
  percentOfOwner: number
}

export type OwnerSummary = {
  owner: OwnerId
  totalDollar: number
  cashTotalDollar: number
  accounts: OwnerAccountSummary[]
}

export type OwnerSummaryResult = {
  owners: OwnerSummary[]
  grandTotalDollar: number
  grandCashTotalDollar: number
}

export type AggregatedTableRow = {
  ticker: string
  isCash: boolean
  quantity: number | null
  price: number | null
  dayChangePercent: number | null
  totalDollar: number | null
  percentOfSelectedTotal: number
  valuationStatus: 'ok' | 'missing-price'
}

export type AggregatedTableResult = {
  rows: AggregatedTableRow[]
  selectedTotalDollar: number
}

export type AggregatedTableSortKey =
  | 'ticker'
  | 'type'
  | 'category'
  | 'dayChangePercent'
  | 'totalDollar'
  | 'themeEtfPercent'
  | 'percentOfSelectedTotal'

export type SortDirection = 'asc' | 'desc'

export type AggregatedTableSort = {
  key: AggregatedTableSortKey
  direction: SortDirection
}

export const DEFAULT_AGGREGATED_TABLE_SORT: AggregatedTableSort = {
  key: 'totalDollar',
  direction: 'desc',
}
