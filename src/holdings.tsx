import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'

import { HoldingsTable } from '@/components/portfolio/holdings-table'
import { OwnerSummary } from '@/components/portfolio/owner-summary'
import { PortfolioFilters } from '@/components/portfolio/portfolio-filters'
import { PortfolioLoadingSkeleton } from '@/components/portfolio/portfolio-loading-skeleton'
import {
  PortfolioTargetSummary,
  PortfolioTargetSummarySkeleton,
} from '@/components/portfolio/portfolio-target-summary'
import { QueryError } from '@/components/query-error'
import {
  TaxonomySummary,
  TaxonomySummarySkeleton,
} from '@/components/taxonomy-summary'
import { Button } from '@/components/ui/button'
import { GearIcon } from '@/components/ui/gear-icon'
import { RetryIcon } from '@/components/ui/retry-icon'
import { usePortfolioFilterUrlState } from '@/helpers/portfolio-filter-url'
import {
  buildImpliedTargetBreakdown,
  buildSliceTotalsFromOwnerSummary,
} from '@/helpers/portfolio-targets'
import {
  useFailedPriceRetryCoordinator,
  usePortfolioPricesQuery,
  usePortfolioTargetsQuery,
  usePortfolioViewQuery,
  useTickerTaxonomyQuery,
} from '@/hooks/portfolio'
import {
  type PortfolioPosition,
  buildAggregatedTableRows,
  buildOwnerSummary,
} from '@/lib/portfolio-view'
import { buildTaxonomyBreakdown, indexTickerTaxonomyByTicker } from '@/lib/taxonomy'

const EMPTY_POSITIONS: PortfolioPosition[] = []

export function HomePage() {
  const {
    selectedOwners,
    selectedAccounts,
    tableSort,
    setSelectedOwners,
    setSelectedAccounts,
    setTableSort,
  } = usePortfolioFilterUrlState()

  const portfolioViewQuery = usePortfolioViewQuery()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()
  const portfolioTargetsQuery = usePortfolioTargetsQuery()
  const positions = portfolioViewQuery.data?.positions ?? EMPTY_POSITIONS

  const tickers = useMemo(
    () =>
      [
        ...new Set(
          positions.filter((position) => !position.isCash).map((position) => position.ticker),
        ),
      ].sort(),
    [positions],
  )
  const pricesQuery = usePortfolioPricesQuery(tickers)
  const failedPriceRetry = useFailedPriceRetryCoordinator({
    tickers,
    prices: pricesQuery.data,
    isBaseFetching: pricesQuery.isFetching,
    baseDataUpdatedAt: pricesQuery.dataUpdatedAt,
  })

  const ownerSummary = useMemo(
    () =>
      buildOwnerSummary({
        positions,
        priceByTicker: failedPriceRetry.prices,
      }),
    [failedPriceRetry.prices, positions],
  )

  const tableRowsResult = useMemo(
    () =>
      buildAggregatedTableRows({
        positions,
        selectedOwners,
        selectedAccounts,
        priceByTicker: failedPriceRetry.prices,
        sort: tableSort,
      }),
    [failedPriceRetry.prices, positions, selectedAccounts, selectedOwners, tableSort],
  )

  const taxonomyBreakdown = useMemo(
    () =>
      buildTaxonomyBreakdown({
        rows: tableRowsResult.rows,
        taxonomyByTicker: indexTickerTaxonomyByTicker(tickerTaxonomyQuery.data?.tickers ?? []),
      }),
    [tableRowsResult.rows, tickerTaxonomyQuery.data?.tickers],
  )
  const targetBreakdown = buildImpliedTargetBreakdown({
    actualByBucket: {
      cash: taxonomyBreakdown.typeTotals.cash,
      core: taxonomyBreakdown.strategyTotals.core,
      growth: taxonomyBreakdown.strategyTotals.growth,
    },
    selectedAccounts,
    selectedOwners,
    selectedTotalDollar: tableRowsResult.selectedTotalDollar,
    sliceTotals: buildSliceTotalsFromOwnerSummary(ownerSummary),
    targets: portfolioTargetsQuery.data?.targets ?? [],
  })

  const handlePortfolioRetry = useCallback(() => {
    void portfolioViewQuery.refetch()
  }, [portfolioViewQuery])
  const handleTickerTaxonomyRetry = useCallback(() => {
    void tickerTaxonomyQuery.refetch()
  }, [tickerTaxonomyQuery])
  const handleForceRetryQuotes = useCallback(() => {
    void failedPriceRetry.retryFailedNow()
  }, [failedPriceRetry])
  const handlePortfolioTargetsRetry = useCallback(() => {
    void portfolioTargetsQuery.refetch()
  }, [portfolioTargetsQuery])
  const canForceRetryQuotes =
    failedPriceRetry.isCapped && failedPriceRetry.failedCount > 0

  return (
    <main className="mx-auto w-full max-w-[100rem] space-y-5 px-6 py-5">
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Portfolio</h1>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/design-v0">Open V0 Design Baseline</Link>
            </Button>
            {canForceRetryQuotes ? (
              <Button
                aria-label="Force retry failed quotes"
                className="h-9 w-9 p-0"
                onClick={handleForceRetryQuotes}
                size="sm"
                title={`Retry ${failedPriceRetry.failedCount} failed quote${failedPriceRetry.failedCount === 1 ? '' : 's'}`}
                type="button"
                variant="outline"
              >
                <RetryIcon />
              </Button>
            ) : null}
            <Button asChild className="h-9 w-9 p-0" size="sm" variant="outline">
              <Link aria-label="Open tagging workspace" to="/tagging">
                <GearIcon />
              </Link>
            </Button>
          </div>
        </div>
        <p className="text-muted-foreground text-sm">
          Portfolio view with owner/account filters and live-or-stale quote context.
        </p>
      </header>

      {portfolioViewQuery.isLoading ? <PortfolioLoadingSkeleton /> : null}

      {portfolioViewQuery.error ? (
        <QueryError
          title="Failed to load portfolio view"
          message={portfolioViewQuery.error.message}
          onRetry={handlePortfolioRetry}
          isRetrying={portfolioViewQuery.isFetching}
        />
      ) : null}

      {!portfolioViewQuery.error && !portfolioViewQuery.isLoading ? (
        <>
          <OwnerSummary summary={ownerSummary} />

          <PortfolioFilters
            selectedAccounts={selectedAccounts}
            selectedOwners={selectedOwners}
            onAccountsChange={setSelectedAccounts}
            onOwnersChange={setSelectedOwners}
          />

          <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_30rem]">
            <HoldingsTable
              onSortChange={setTableSort}
              rows={tableRowsResult.rows}
              selectedTotalDollar={tableRowsResult.selectedTotalDollar}
              sort={tableSort}
            />

            <aside className="space-y-4">
              {tickerTaxonomyQuery.isLoading ? <TaxonomySummarySkeleton /> : null}

              {tickerTaxonomyQuery.error ? (
                <QueryError
                  title="Failed to load taxonomy breakdown"
                  message={tickerTaxonomyQuery.error.message}
                  onRetry={handleTickerTaxonomyRetry}
                />
              ) : null}

              {!tickerTaxonomyQuery.isLoading && !tickerTaxonomyQuery.error ? (
                <TaxonomySummary breakdown={taxonomyBreakdown} />
              ) : null}

              {portfolioTargetsQuery.isLoading ? <PortfolioTargetSummarySkeleton /> : null}

              {portfolioTargetsQuery.error ? (
                <QueryError
                  title="Failed to load portfolio targets"
                  message={portfolioTargetsQuery.error.message}
                  onRetry={handlePortfolioTargetsRetry}
                />
              ) : null}

              {!portfolioTargetsQuery.isLoading && !portfolioTargetsQuery.error ? (
                <PortfolioTargetSummary
                  coveredTotalDollar={targetBreakdown.coveredTotalDollar}
                  missingSlices={targetBreakdown.missingSlices}
                  rows={targetBreakdown.rows}
                  selectedTotalDollar={tableRowsResult.selectedTotalDollar}
                />
              ) : null}
            </aside>
          </section>

        </>
      ) : null}
    </main>
  )
}
