import { type AccountType, type OwnerId } from '@/lib/model'
import { type PortfolioSliceTarget, type TickerTargetItem } from '@/api/types'
import { type OwnerSummaryResult } from '@/lib/portfolio-view'

export type PortfolioSliceTotal = {
  owner: OwnerId
  accountType: AccountType
  totalDollar: number
}

export type TargetBucket = 'cash' | 'core' | 'growth'

export type TargetBreakdownRow = {
  bucket: TargetBucket
  actualDollar: number
  actualPercentOfSelected: number
  targetDollar: number
  targetPercentOfSelected: number
}

export type ImpliedTargetBreakdown = {
  rows: TargetBreakdownRow[]
  coveredTotalDollar: number
  missingSlices: Array<{ owner: OwnerId; accountType: AccountType }>
}

type BuildImpliedTargetBreakdownParams = {
  sliceTotals: PortfolioSliceTotal[]
  targets: PortfolioSliceTarget[]
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
  selectedTotalDollar: number
  actualByBucket: {
    cash: number
    core: number
    growth: number
  }
}

export function buildImpliedTargetBreakdown({
  sliceTotals,
  targets,
  selectedOwners,
  selectedAccounts,
  selectedTotalDollar,
  actualByBucket,
}: BuildImpliedTargetBreakdownParams): ImpliedTargetBreakdown {
  const selectedOwnersSet = new Set(selectedOwners)
  const selectedAccountsSet = new Set(selectedAccounts)
  const targetBySlice = new Map<string, PortfolioSliceTarget>()

  for (const target of targets) {
    targetBySlice.set(buildSliceKey(target.owner, target.accountType), target)
  }

  let coveredTotalDollar = 0
  let targetCashDollar = 0
  let targetCoreDollar = 0
  let targetGrowthDollar = 0
  const missingSlices: Array<{ owner: OwnerId; accountType: AccountType }> = []

  for (const slice of sliceTotals) {
    if (!selectedOwnersSet.has(slice.owner) || !selectedAccountsSet.has(slice.accountType)) {
      continue
    }
    if (!Number.isFinite(slice.totalDollar) || slice.totalDollar <= 0) {
      continue
    }

    const target = targetBySlice.get(buildSliceKey(slice.owner, slice.accountType))
    if (!target) {
      missingSlices.push({ owner: slice.owner, accountType: slice.accountType })
      continue
    }

    coveredTotalDollar += slice.totalDollar
    targetCashDollar += slice.totalDollar * target.cashTargetPct
    targetCoreDollar += slice.totalDollar * target.coreTargetPct
    targetGrowthDollar += slice.totalDollar * target.growthTargetPct
  }

  const rows: TargetBreakdownRow[] = [
    {
      bucket: 'cash',
      actualDollar: actualByBucket.cash,
      actualPercentOfSelected: percent(actualByBucket.cash, selectedTotalDollar),
      targetDollar: targetCashDollar,
      targetPercentOfSelected: percent(targetCashDollar, selectedTotalDollar),
    },
    {
      bucket: 'core',
      actualDollar: actualByBucket.core,
      actualPercentOfSelected: percent(actualByBucket.core, selectedTotalDollar),
      targetDollar: targetCoreDollar,
      targetPercentOfSelected: percent(targetCoreDollar, selectedTotalDollar),
    },
    {
      bucket: 'growth',
      actualDollar: actualByBucket.growth,
      actualPercentOfSelected: percent(actualByBucket.growth, selectedTotalDollar),
      targetDollar: targetGrowthDollar,
      targetPercentOfSelected: percent(targetGrowthDollar, selectedTotalDollar),
    },
  ]

  return {
    rows,
    coveredTotalDollar,
    missingSlices,
  }
}

export function buildSliceTotalsFromOwnerSummary(
  summary: OwnerSummaryResult,
): PortfolioSliceTotal[] {
  return summary.owners.flatMap((owner) =>
    owner.accounts.map((account) => ({
      owner: owner.owner,
      accountType: account.accountType,
      totalDollar: account.totalDollar,
    })),
  )
}

export function findPortfolioSliceTarget(
  targets: PortfolioSliceTarget[],
  owner: OwnerId,
  accountType: AccountType,
): PortfolioSliceTarget | null {
  for (const target of targets) {
    if (target.owner === owner && target.accountType === accountType) {
      return target
    }
  }
  return null
}

type BuildTickerTargetDollarByTickerParams = {
  sliceTotals: PortfolioSliceTotal[]
  tickerTargets: TickerTargetItem[]
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
}

export function buildTickerTargetDollarByTicker({
  sliceTotals,
  tickerTargets,
  selectedOwners,
  selectedAccounts,
}: BuildTickerTargetDollarByTickerParams): Record<string, number> {
  const selectedOwnersSet = new Set(selectedOwners)
  const selectedAccountsSet = new Set(selectedAccounts)
  const selectedSliceTotalsByKey = new Map<string, number>()

  for (const slice of sliceTotals) {
    if (
      !selectedOwnersSet.has(slice.owner) ||
      !selectedAccountsSet.has(slice.accountType) ||
      !Number.isFinite(slice.totalDollar) ||
      slice.totalDollar <= 0
    ) {
      continue
    }

    selectedSliceTotalsByKey.set(buildSliceKey(slice.owner, slice.accountType), slice.totalDollar)
  }

  const targetDollarByTicker: Record<string, number> = {}

  for (const target of tickerTargets) {
    if (
      !selectedOwnersSet.has(target.owner) ||
      !selectedAccountsSet.has(target.accountType) ||
      !Number.isFinite(target.targetPctOfAccount) ||
      target.targetPctOfAccount < 0
    ) {
      continue
    }

    const sliceTotal = selectedSliceTotalsByKey.get(buildSliceKey(target.owner, target.accountType)) ?? 0
    if (sliceTotal <= 0) {
      continue
    }

    const ticker = target.ticker.toUpperCase()
    targetDollarByTicker[ticker] = (targetDollarByTicker[ticker] ?? 0) + target.targetPctOfAccount * sliceTotal
  }

  return targetDollarByTicker
}

function buildSliceKey(owner: OwnerId, accountType: AccountType): string {
  return `${owner}:${accountType}`
}

function percent(value: number, total: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) {
    return 0
  }
  return value / total
}
