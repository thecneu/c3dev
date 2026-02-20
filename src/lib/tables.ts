import { ACCOUNT_TYPES, type AccountType, type HoldingsImportState, type ImportedHoldingRow, OWNERS, type OwnerId } from './model'

export interface PortfolioTableRow {
  ticker: string
  amount: number | null
  totalDollar: number
  percentOfPortfolio: number
  isCash: boolean
}

export interface PortfolioTable {
  owner: OwnerId
  type: AccountType
  title: string
  rows: PortfolioTableRow[]
  portfolioTotalDollar: number
  cashTotalDollar: number
}

export interface CashSummaryRow {
  owner: OwnerId
  type: AccountType
  title: string
  cashTotalDollar: number
  portfolioTotalDollar: number
}

interface PortfolioViewData {
  cashSummary: CashSummaryRow[]
  tables: PortfolioTable[]
}

interface TickerAggregate {
  ticker: string
  amount: number | null
  totalDollar: number
  isCash: boolean
}

export function buildPortfolioViewData(importState: HoldingsImportState): PortfolioViewData {
  const tables = OWNERS.flatMap((owner) => {
    const ownerRows = importState.bundles[owner]?.rows ?? []

    return ACCOUNT_TYPES.map((type) => {
      const aggregates = aggregateOwnerTypeRows(ownerRows, type)
      const portfolioTotalDollar = aggregates.reduce((sum, row) => sum + row.totalDollar, 0)

      const rows: PortfolioTableRow[] = aggregates
        .map((row) => ({
          ticker: row.ticker,
          amount: row.amount,
          totalDollar: row.totalDollar,
          isCash: row.isCash,
          percentOfPortfolio: portfolioTotalDollar > 0 ? row.totalDollar / portfolioTotalDollar : 0,
        }))
        .sort((left, right) => {
          if (left.isCash && !right.isCash) {
            return -1
          }
          if (!left.isCash && right.isCash) {
            return 1
          }
          if (right.percentOfPortfolio !== left.percentOfPortfolio) {
            return right.percentOfPortfolio - left.percentOfPortfolio
          }
          return left.ticker.localeCompare(right.ticker)
        })

      const cashTotalDollar = rows.find((row) => row.isCash)?.totalDollar ?? 0

      return {
        owner,
        type,
        title: `${ownerLabel(owner)} - ${typeLabel(type)}`,
        rows,
        portfolioTotalDollar,
        cashTotalDollar,
      }
    })
  })

  const cashSummary = tables.map((table) => ({
    owner: table.owner,
    type: table.type,
    title: table.title,
    cashTotalDollar: table.cashTotalDollar,
    portfolioTotalDollar: table.portfolioTotalDollar,
  }))

  return { cashSummary, tables }
}

function aggregateOwnerTypeRows(rows: ImportedHoldingRow[], type: AccountType): TickerAggregate[] {
  const byTicker = new Map<string, TickerAggregate>()

  for (const row of rows) {
    const { ticker } = row
    const totalDollar = dollarForType(row, type)

    if (totalDollar === null || totalDollar <= 0) {
      continue
    }

    const isCash = ticker === 'CASH'
    const amount = isCash ? null : amountForType(row, type)
    if (!isCash && (amount === null || amount <= 0)) {
      continue
    }

    const existing = byTicker.get(ticker)

    if (!existing) {
      byTicker.set(ticker, {
        ticker,
        amount,
        totalDollar,
        isCash,
      })
      continue
    }

    existing.totalDollar += totalDollar
    existing.amount = isCash ? null : sumNullable(existing.amount, amount)
  }

  return [...byTicker.values()]
}

function dollarForType(row: ImportedHoldingRow, type: AccountType): number | null {
  switch (type) {
    case 'tax':
      return row.taxCash
    case 'trad':
      return row.tradCash
    case 'roth':
      return row.rothCash
  }
}

function amountForType(row: ImportedHoldingRow, type: AccountType): number | null {
  switch (type) {
    case 'tax':
      return row.taxShares
    case 'trad':
      return row.tradShares
    case 'roth':
      return row.rothShares
  }
}

function sumNullable(left: number | null, right: number | null): number | null {
  if (left === null && right === null) {
    return null
  }
  return (left ?? 0) + (right ?? 0)
}

function ownerLabel(owner: OwnerId): string {
  return owner === 'me' ? 'Me' : 'Wife'
}

function typeLabel(type: AccountType): string {
  switch (type) {
    case 'tax':
      return 'Tax'
    case 'trad':
      return 'Trad'
    case 'roth':
      return 'Roth'
  }
}
