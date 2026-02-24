import { useState } from 'react'

import {
  type UpsertPortfolioTargetPayload,
  type UpsertTickerTargetPayload,
} from '@/api/types'
import { type BucketSnapshot } from '@/helpers/portfolio-target-editor-types'
import {
  buildSliceTotalsFromOwnerSummary,
  findPortfolioSliceTarget,
} from '@/helpers/portfolio-targets'
import { buildTickerTargetSections } from '@/helpers/ticker-targets'
import {
  usePortfolioPricesQuery,
  usePortfolioTargetsQuery,
  usePortfolioViewQuery,
  useTickerTargetsQuery,
  useTickerTaxonomyQuery,
  useUpsertPortfolioTargetMutation,
  useUpsertTickerTargetMutation,
  useUpsertTickerTargetsBatchMutation,
} from '@/hooks/portfolio'
import { ACCOUNT_TYPES, type AccountType, type OwnerId } from '@/lib/model'
import { buildAggregatedTableRows, buildOwnerSummary } from '@/lib/portfolio-view'
import { buildTaxonomyBreakdown, indexTickerTaxonomyByTicker } from '@/lib/taxonomy'

type OwnerAccountTargetSection = {
  accountType: AccountType
  existingTarget: {
    owner: OwnerId
    accountType: AccountType
    cashTargetPct: number
    coreTargetPct: number
    growthTargetPct: number
  } | null
  snapshotRows: BucketSnapshot[]
  snapshotTotalDollar: number
}

export function usePortfolioTargetsWorkspace() {
  const [selectedOwner, setSelectedOwner] = useState<OwnerId>('me')
  const [savingAccountType, setSavingAccountType] = useState<AccountType | null>(null)

  const portfolioViewQuery = usePortfolioViewQuery()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()
  const portfolioTargetsQuery = usePortfolioTargetsQuery()
  const tickerTargetsQuery = useTickerTargetsQuery(selectedOwner)
  const upsertPortfolioTargetMutation = useUpsertPortfolioTargetMutation()
  const upsertTickerTargetMutation = useUpsertTickerTargetMutation()
  const upsertTickerTargetsBatchMutation = useUpsertTickerTargetsBatchMutation()

  const positions = portfolioViewQuery.data?.positions ?? []
  const tickers = [...new Set(positions.filter((position) => !position.isCash).map((position) => position.ticker))].sort()
  const pricesQuery = usePortfolioPricesQuery(tickers)

  const ownerSummary = buildOwnerSummary({
    positions,
    priceByTicker: pricesQuery.data,
  })

  const sliceTotals = buildSliceTotalsFromOwnerSummary(ownerSummary)
  const taxonomyByTicker = indexTickerTaxonomyByTicker(tickerTaxonomyQuery.data?.tickers ?? [])
  const accountSections: OwnerAccountTargetSection[] = ACCOUNT_TYPES.map((accountType) => {
    const rowsResult = buildAggregatedTableRows({
      positions,
      selectedOwners: [selectedOwner],
      selectedAccounts: [accountType],
      priceByTicker: pricesQuery.data,
    })

    const taxonomyBreakdown = buildTaxonomyBreakdown({
      rows: rowsResult.rows,
      taxonomyByTicker,
    })

    const snapshotRows: BucketSnapshot[] = [
      {
        bucket: 'cash',
        dollar: taxonomyBreakdown.typeTotals.cash,
        percent: percent(taxonomyBreakdown.typeTotals.cash, rowsResult.selectedTotalDollar),
      },
      {
        bucket: 'core',
        dollar: taxonomyBreakdown.strategyTotals.core,
        percent: percent(taxonomyBreakdown.strategyTotals.core, rowsResult.selectedTotalDollar),
      },
      {
        bucket: 'growth',
        dollar: taxonomyBreakdown.strategyTotals.growth,
        percent: percent(taxonomyBreakdown.strategyTotals.growth, rowsResult.selectedTotalDollar),
      },
    ]

    const selectedSlice = sliceTotals.find(
      (slice) => slice.owner === selectedOwner && slice.accountType === accountType,
    )

    return {
      accountType,
      existingTarget: findPortfolioSliceTarget(
        portfolioTargetsQuery.data?.targets ?? [],
        selectedOwner,
        accountType,
      ),
      snapshotRows,
      snapshotTotalDollar: selectedSlice?.totalDollar ?? rowsResult.selectedTotalDollar,
    }
  })
  const tickerTargetSections = buildTickerTargetSections({
    positions,
    selectedOwner,
    priceByTicker: pricesQuery.data,
    taxonomyByTicker,
    tickerTargets: tickerTargetsQuery.data?.targets ?? [],
  })

  async function saveTargetForAccount(
    accountType: AccountType,
    payload: UpsertPortfolioTargetPayload,
  ): Promise<void> {
    setSavingAccountType(accountType)
    try {
      await upsertPortfolioTargetMutation.mutateAsync({
        owner: selectedOwner,
        accountType,
        payload,
      })
    } finally {
      setSavingAccountType(null)
    }
  }

  async function retrySnapshot(): Promise<void> {
    await portfolioViewQuery.refetch()
    await tickerTaxonomyQuery.refetch()
    await pricesQuery.refetch()
  }

  async function saveTickerTarget(
    accountType: AccountType,
    ticker: string,
    payload: UpsertTickerTargetPayload,
  ): Promise<void> {
    await upsertTickerTargetMutation.mutateAsync({
      owner: selectedOwner,
      accountType,
      ticker,
      payload,
    })
  }

  async function saveTickerTargetGroup(
    accountType: AccountType,
    targets: Array<{ ticker: string; targetPctOfAccount: number }>,
  ): Promise<void> {
    await upsertTickerTargetsBatchMutation.mutateAsync({
      owner: selectedOwner,
      accountType,
      payload: { targets },
    })
  }

  return {
    selectedOwner,
    setSelectedOwner,
    saveTargetForAccount,
    saveTickerTarget,
    saveTickerTargetGroup,
    accountSections,
    tickerTargetSections,
    savingAccountType,
    portfolioTargetsQuery,
    tickerTargetsQuery,
    upsertPortfolioTargetMutation,
    upsertTickerTargetMutation,
    upsertTickerTargetsBatchMutation,
    retrySnapshot,
    isLoadingSnapshot:
      portfolioViewQuery.isLoading || tickerTaxonomyQuery.isLoading || pricesQuery.isLoading,
    snapshotError: portfolioViewQuery.error ?? tickerTaxonomyQuery.error ?? pricesQuery.error,
  }
}

function percent(value: number, total: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) {
    return 0
  }
  return value / total
}
