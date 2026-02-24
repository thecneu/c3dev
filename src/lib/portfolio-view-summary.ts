import { ACCOUNT_TYPES, type AccountType, OWNERS, type OwnerId } from './model'
import {
  type OwnerAccountSummary,
  type OwnerSummary,
  type OwnerSummaryResult,
  type PortfolioPosition,
  type PriceLookupItem,
} from './portfolio-view-types'

type BuildSummaryParams = {
  positions: PortfolioPosition[]
  priceByTicker?: Record<string, PriceLookupItem>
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
