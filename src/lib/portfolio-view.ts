import { ACCOUNT_TYPES, type AccountType, OWNERS, type OwnerId } from './model'

export interface PortfolioPosition {
  owner: OwnerId
  accountType: AccountType
  ticker: string
  shares: number | null
  cashDollar: number | null
  isCash: boolean
}

export interface PriceLookupItem {
  price: number | null
  dayChangePercent: number | null
  source: 'live' | 'stale' | 'error'
}

export interface OwnerAccountSummary {
  accountType: AccountType
  totalDollar: number
  cashTotalDollar: number
  percentOfOwner: number
}

export interface OwnerSummary {
  owner: OwnerId
  totalDollar: number
  cashTotalDollar: number
  accounts: OwnerAccountSummary[]
}

export interface OwnerSummaryResult {
  owners: OwnerSummary[]
  grandTotalDollar: number
  grandCashTotalDollar: number
}

export interface AggregatedTableRow {
  ticker: string
  isCash: boolean
  quantity: number | null
  price: number | null
  dayChangePercent: number | null
  totalDollar: number | null
  percentOfSelectedTotal: number
  valuationStatus: 'ok' | 'missing-price'
}

export interface AggregatedTableResult {
  rows: AggregatedTableRow[]
  selectedTotalDollar: number
}

interface BuildSummaryParams {
  positions: PortfolioPosition[]
  priceByTicker?: Record<string, PriceLookupItem>
}

interface BuildTableRowsParams {
  positions: PortfolioPosition[]
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
  priceByTicker?: Record<string, PriceLookupItem>
}

interface PositionDraft {
  ticker: string
  isCash: boolean
  quantity: number
  cashDollar: number
}

export function buildOwnerSummary({
  positions,
  priceByTicker,
}: BuildSummaryParams): OwnerSummaryResult {
  const totalsByOwner = new Map<OwnerId, Map<AccountType, number>>()
  const cashTotalsByOwnerAndAccount = new Map<OwnerId, Map<AccountType, number>>()
  const cashTotalsByOwner = new Map<OwnerId, number>()

  for (const owner of OWNERS) {
    const accountTotals = new Map<AccountType, number>()
    const accountCashTotals = new Map<AccountType, number>()
    for (const accountType of ACCOUNT_TYPES) {
      accountTotals.set(accountType, 0)
      accountCashTotals.set(accountType, 0)
    }
    totalsByOwner.set(owner, accountTotals)
    cashTotalsByOwnerAndAccount.set(owner, accountCashTotals)
    cashTotalsByOwner.set(owner, 0)
  }

  for (const position of positions) {
    const value = resolvePositionDollarValue(position, priceByTicker)
    if (value === null || value <= 0) {
      continue
    }

    const ownerTotals = totalsByOwner.get(position.owner)
    if (!ownerTotals) {
      continue
    }

    const current = ownerTotals.get(position.accountType) ?? 0
    ownerTotals.set(position.accountType, current + value)
    if (position.isCash) {
      const ownerCashTotal = cashTotalsByOwner.get(position.owner) ?? 0
      cashTotalsByOwner.set(position.owner, ownerCashTotal + value)
      const accountCashTotals = cashTotalsByOwnerAndAccount.get(position.owner)
      if (accountCashTotals) {
        const accountCashTotal = accountCashTotals.get(position.accountType) ?? 0
        accountCashTotals.set(position.accountType, accountCashTotal + value)
      }
    }
  }

  const owners: OwnerSummary[] = OWNERS.map((owner) => {
    const ownerTotals = totalsByOwner.get(owner)
    const ownerCashByAccount = cashTotalsByOwnerAndAccount.get(owner)
    const accountTotals: OwnerAccountSummary[] = ACCOUNT_TYPES.map((accountType) => ({
      accountType,
      totalDollar: ownerTotals?.get(accountType) ?? 0,
      cashTotalDollar: ownerCashByAccount?.get(accountType) ?? 0,
      percentOfOwner: 0,
    }))

    const ownerTotalDollar = accountTotals.reduce((sum, account) => sum + account.totalDollar, 0)

    return {
      owner,
      totalDollar: ownerTotalDollar,
      cashTotalDollar: cashTotalsByOwner.get(owner) ?? 0,
      accounts: accountTotals.map((account) => ({
        accountType: account.accountType,
        totalDollar: account.totalDollar,
        cashTotalDollar: account.cashTotalDollar,
        percentOfOwner: ownerTotalDollar > 0 ? account.totalDollar / ownerTotalDollar : 0,
      })),
    }
  })

  const grandTotalDollar = owners.reduce((sum, owner) => sum + owner.totalDollar, 0)
  const grandCashTotalDollar = owners.reduce((sum, owner) => sum + owner.cashTotalDollar, 0)

  return {
    owners,
    grandTotalDollar,
    grandCashTotalDollar,
  }
}

export function buildAggregatedTableRows({
  positions,
  selectedOwners,
  selectedAccounts,
  priceByTicker,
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

  rowsWithPercent.sort((left, right) => {
    if (left.isCash && !right.isCash) {
      return -1
    }
    if (!left.isCash && right.isCash) {
      return 1
    }

    const leftValue = left.totalDollar ?? -1
    const rightValue = right.totalDollar ?? -1
    if (rightValue !== leftValue) {
      return rightValue - leftValue
    }

    return left.ticker.localeCompare(right.ticker)
  })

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

function resolvePositionDollarValue(
  position: PortfolioPosition,
  priceByTicker?: Record<string, PriceLookupItem>,
): number | null {
  if (position.isCash) {
    return normalizePositiveNumber(position.cashDollar)
  }

  const shares = normalizePositiveNumber(position.shares)
  if (shares === null) {
    return null
  }

  const priceEntry = priceByTicker?.[position.ticker]
  if (!priceEntry || priceEntry.price === null || priceEntry.price <= 0 || priceEntry.source === 'error') {
    return null
  }

  return shares * priceEntry.price
}

function normalizePositiveNumber(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}
