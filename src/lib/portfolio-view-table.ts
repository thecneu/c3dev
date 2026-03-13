import { type AccountType, type OwnerId } from './model'
import {
  type AggregatedTableResult,
  type AggregatedTableRow,
  type AggregatedTableSort,
  type AggregatedTableSortKey,
  DEFAULT_AGGREGATED_TABLE_SORT,
  type PortfolioPosition,
  type PriceLookupItem,
  type SortDirection,
} from './portfolio-view-types'

type BuildTableRowsParams = {
  positions: PortfolioPosition[]
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
  priceByTicker?: Record<string, PriceLookupItem>
  sort?: AggregatedTableSort
}

type PositionDraft = {
  ticker: string
  isCash: boolean
  quantity: number
  cashDollar: number
}

export function buildAggregatedTableRows({
  positions,
  selectedOwners,
  selectedAccounts,
  priceByTicker,
  sort = DEFAULT_AGGREGATED_TABLE_SORT,
}: BuildTableRowsParams): AggregatedTableResult {
  const selectedOwnersSet = new Set(selectedOwners)
  const selectedAccountsSet = new Set(selectedAccounts)
  const draftsByTicker = new Map<string, PositionDraft>()

  for (const position of positions) {
    if (!selectedOwnersSet.has(position.owner) || !selectedAccountsSet.has(position.accountType)) {
      continue
    }

    const existing = draftsByTicker.get(position.ticker)

    if (position.isCash) {
      const cashDollar = normalizePositiveNumber(position.cashDollar)
      if (cashDollar === null) {
        continue
      }

      if (existing) {
        existing.cashDollar += cashDollar
        existing.isCash = true
      } else {
        draftsByTicker.set(position.ticker, {
          ticker: position.ticker,
          isCash: true,
          quantity: 0,
          cashDollar,
        })
      }
      continue
    }

    const shares = normalizePositiveNumber(position.shares)
    if (shares === null) {
      continue
    }

    if (existing) {
      existing.quantity += shares
    } else {
      draftsByTicker.set(position.ticker, {
        ticker: position.ticker,
        isCash: false,
        quantity: shares,
        cashDollar: 0,
      })
    }
  }

  const rows: AggregatedTableRow[] = [...draftsByTicker.values()]
    .map((draft) => toTableRow(draft, priceByTicker))
    .filter((row) => row.totalDollar !== 0 || row.valuationStatus === 'missing-price')

  const selectedTotalDollar = rows.reduce((sum, row) => {
    if (row.totalDollar === null) {
      return sum
    }
    return sum + row.totalDollar
  }, 0)

  const rowsWithPercent = rows.map((row) => {
    const percentOfSelectedTotal =
      row.totalDollar !== null && selectedTotalDollar > 0 ? row.totalDollar / selectedTotalDollar : 0
    return {
      ticker: row.ticker,
      isCash: row.isCash,
      quantity: row.quantity,
      price: row.price,
      dayChangePercent: row.dayChangePercent,
      totalDollar: row.totalDollar,
      valuationStatus: row.valuationStatus,
      percentOfSelectedTotal,
    }
  })

  rowsWithPercent.sort((left, right) => compareAggregatedTableRows(left, right, sort))

  return {
    rows: rowsWithPercent,
    selectedTotalDollar,
  }
}

function toTableRow(
  draft: PositionDraft,
  priceByTicker?: Record<string, PriceLookupItem>,
): AggregatedTableRow {
  if (draft.isCash) {
    return {
      ticker: draft.ticker,
      isCash: true,
      quantity: null,
      price: null,
      dayChangePercent: null,
      totalDollar: draft.cashDollar,
      percentOfSelectedTotal: 0,
      valuationStatus: 'ok',
    }
  }

  const priceEntry = priceByTicker?.[draft.ticker]
  if (!priceEntry || priceEntry.price === null || priceEntry.price <= 0 || priceEntry.source === 'error') {
    return {
      ticker: draft.ticker,
      isCash: false,
      quantity: draft.quantity,
      price: null,
      dayChangePercent: null,
      totalDollar: null,
      percentOfSelectedTotal: 0,
      valuationStatus: 'missing-price',
    }
  }

  return {
    ticker: draft.ticker,
    isCash: false,
    quantity: draft.quantity,
    price: priceEntry.price,
    dayChangePercent: priceEntry.dayChangePercent,
    totalDollar: draft.quantity * priceEntry.price,
    percentOfSelectedTotal: 0,
    valuationStatus: 'ok',
  }
}

function normalizePositiveNumber(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

function compareAggregatedTableRows(
  left: AggregatedTableRow,
  right: AggregatedTableRow,
  sort: AggregatedTableSort,
): number {
  const cashPriority = compareCashPinnedRows(left, right)
  if (cashPriority !== 0) {
    return cashPriority
  }

  if (sort.key === 'ticker') {
    const tickerOrder = left.ticker.localeCompare(right.ticker)
    if (tickerOrder !== 0) {
      return sort.direction === 'asc' ? tickerOrder : -tickerOrder
    }
    return 0
  }

  const valueOrder = compareNullableNumbers(
    resolveSortableValue(left, sort.key),
    resolveSortableValue(right, sort.key),
    sort.direction,
  )
  if (valueOrder !== 0) {
    return valueOrder
  }

  return left.ticker.localeCompare(right.ticker)
}

function compareCashPinnedRows(left: AggregatedTableRow, right: AggregatedTableRow): number {
  if (left.isCash === right.isCash) {
    return 0
  }
  return left.isCash ? -1 : 1
}

function compareNullableNumbers(
  left: number | null,
  right: number | null,
  direction: SortDirection,
): number {
  if (left === null && right === null) {
    return 0
  }
  if (left === null) {
    return 1
  }
  if (right === null) {
    return -1
  }
  if (left === right) {
    return 0
  }
  return direction === 'asc' ? left - right : right - left
}

function resolveSortableValue(
  row: AggregatedTableRow,
  key: Exclude<AggregatedTableSortKey, 'ticker'>,
): number | null {
  if (key === 'type') {
    return null
  }

  if (key === 'themeEtfPercent') {
    if (row.totalDollar === null) {
      return null
    }
    return normalizeSortableNumber(row.percentOfSelectedTotal)
  }

  if (key === 'percentOfSelectedTotal') {
    if (row.totalDollar === null) {
      return null
    }
    return normalizeSortableNumber(row.percentOfSelectedTotal)
  }

  if (key === 'dayChangePercent') {
    return normalizeSortableNumber(row.dayChangePercent)
  }

  return normalizeSortableNumber(row.totalDollar)
}

function normalizeSortableNumber(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) {
    return null
  }
  return value
}
