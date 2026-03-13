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
  usePortfolioTargetsQuery,
  useTickerTargetsQuery,
  useUpsertPortfolioTargetMutation,
  useUpsertTickerTargetMutation,
  useUpsertTickerTargetsBatchMutation,
} from '@/hooks/portfolio'
import { usePortfolioSnapshot } from '@/hooks/use-portfolio-snapshot'
import { ACCOUNT_TYPES, type AccountType, type OwnerId } from '@/lib/model'
import { buildAggregatedTableRows } from '@/lib/portfolio-view'
import { buildTaxonomyBreakdown } from '@/lib/taxonomy'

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

  const snapshot = usePortfolioSnapshot()
  const portfolioTargetsQuery = usePortfolioTargetsQuery()
  const tickerTargetsQuery = useTickerTargetsQuery(selectedOwner)
  const upsertPortfolioTargetMutation = useUpsertPortfolioTargetMutation()
  const upsertTickerTargetMutation = useUpsertTickerTargetMutation()
  const upsertTickerTargetsBatchMutation = useUpsertTickerTargetsBatchMutation()

  const sliceTotals = buildSliceTotalsFromOwnerSummary(snapshot.ownerSummary)
  const accountSections: OwnerAccountTargetSection[] = ACCOUNT_TYPES.map((accountType) => {
    const rowsResult = buildAggregatedTableRows({
      positions: snapshot.positions,
      selectedOwners: [selectedOwner],
      selectedAccounts: [accountType],
      priceByTicker: snapshot.pricesQuery.data,
    })

    const taxonomyBreakdown = buildTaxonomyBreakdown({
      rows: rowsResult.rows,
      taxonomyByTicker: snapshot.taxonomyByTicker,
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
    positions: snapshot.positions,
    selectedOwner,
    priceByTicker: snapshot.pricesQuery.data,
    taxonomyByTicker: snapshot.taxonomyByTicker,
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
    await snapshot.portfolioViewQuery.refetch()
    await snapshot.tickerTaxonomyQuery.refetch()
    await snapshot.pricesQuery.refetch()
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
      snapshot.portfolioViewQuery.isLoading ||
      snapshot.tickerTaxonomyQuery.isLoading ||
      snapshot.pricesQuery.isLoading,
    snapshotError:
      snapshot.portfolioViewQuery.error ??
      snapshot.tickerTaxonomyQuery.error ??
      snapshot.pricesQuery.error,
  }
}

function percent(value: number, total: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) {
    return 0
  }
  return value / total
}
