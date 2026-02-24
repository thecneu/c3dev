import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'

import { HoldingsTable } from '@/components/holdings-table/holdings-table'
import { OwnerSummary } from '@/components/owner-summary/owner-summary'
import { PortfolioFilters } from '@/components/portfolio-filters/portfolio-filters'
import { PortfolioLoadingSkeleton } from '@/components/portfolio-loading-skeleton/portfolio-loading-skeleton'
import { QueryError } from '@/components/query-error/query-error'
import {
  TaxonomySummary,
  TaxonomySummarySkeleton,
} from '@/components/taxonomy-summary/taxonomy-summary'
import { Button } from '@/components/ui/button'
import { GearIcon } from '@/components/ui/gear-icon'
import { usePortfolioFilterUrlState } from '@/helpers/portfolio-filter-url'
import {
  useFailedPriceRetryCoordinator,
  usePortfolioPricesQuery,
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

  const {
    live: livePriceCount,
    stale: stalePriceCount,
    error: errorPriceCount,
    total: totalPriceCount,
  } = buildPriceStats(failedPriceRetry.prices)
  const priceRetryStatusText = buildPriceRetryStatusText({
    failedCount: failedPriceRetry.failedCount,
    isCapped: failedPriceRetry.isCapped,
    isRetrying: failedPriceRetry.isRetrying,
    maxRetries: failedPriceRetry.maxRetries,
    nextRetryDelayMs: failedPriceRetry.nextRetryDelayMs,
    retriesCompleted: failedPriceRetry.retriesCompleted,
  })

  const handlePortfolioRetry = useCallback(() => {
    void portfolioViewQuery.refetch()
  }, [portfolioViewQuery])
  const handleTickerTaxonomyRetry = useCallback(() => {
    void tickerTaxonomyQuery.refetch()
  }, [tickerTaxonomyQuery])
  const handlePricesRetry = useCallback(() => {
    void pricesQuery.refetch()
  }, [pricesQuery])
  const { retryFailedNow } = failedPriceRetry
  const handleRetryFailedQuotes = useCallback(() => {
    void retryFailedNow()
  }, [retryFailedNow])

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-5">
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Phase 0.2 - Portfolio Workspace</h1>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/design-v0">Open V0 Design Baseline</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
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

          <HoldingsTable
            onSortChange={setTableSort}
            rows={tableRowsResult.rows}
            selectedTotalDollar={tableRowsResult.selectedTotalDollar}
            sort={tableSort}
          />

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

          {tickers.length > 0 ? (
            <PriceStatusBanner
              failedCount={failedPriceRetry.failedCount}
              errorCount={errorPriceCount}
              isFetching={pricesQuery.isFetching}
              isRetrying={failedPriceRetry.isRetrying}
              liveCount={livePriceCount}
              onRetry={handleRetryFailedQuotes}
              retryStatusText={priceRetryStatusText}
              staleCount={stalePriceCount}
              totalCount={totalPriceCount}
            />
          ) : null}

          {pricesQuery.error ? (
            <QueryError
              title="Failed to load prices"
              message={pricesQuery.error.message}
              onRetry={handlePricesRetry}
              isRetrying={pricesQuery.isFetching}
            />
          ) : null}
        </>
      ) : null}
    </main>
  )
}

type PriceStatusBannerProps = {
  errorCount: number
  failedCount: number
  isFetching: boolean
  isRetrying: boolean
  liveCount: number
  onRetry: () => void
  retryStatusText: string | null
  staleCount: number
  totalCount: number
}

function PriceStatusBanner({
  errorCount,
  failedCount,
  isFetching,
  isRetrying,
  liveCount,
  onRetry,
  retryStatusText,
  staleCount,
  totalCount,
}: PriceStatusBannerProps) {
  return (
    <section className="border-border text-muted-foreground rounded-md border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          Prices ({totalCount}): live {liveCount}, stale {staleCount}, errors {errorCount}
          {isFetching ? ' - refreshing...' : null}
          {retryStatusText ? ` - ${retryStatusText}` : null}
        </p>
        {failedCount > 0 ? (
          <Button disabled={isRetrying} onClick={onRetry} size="sm" type="button" variant="outline">
            {isRetrying ? 'Retrying failed...' : 'Retry failed now'}
          </Button>
        ) : null}
      </div>
    </section>
  )
}

type PriceStats = {
  live: number
  stale: number
  error: number
  total: number
}

function buildPriceStats(
  prices: Record<string, { source: 'live' | 'stale' | 'error' }> | undefined,
): PriceStats {
  const entries = Object.values(prices ?? {})
  return {
    live: entries.filter((entry) => entry.source === 'live').length,
    stale: entries.filter((entry) => entry.source === 'stale').length,
    error: entries.filter((entry) => entry.source === 'error').length,
    total: entries.length,
  }
}

type PriceRetryStatusParams = {
  failedCount: number
  isCapped: boolean
  isRetrying: boolean
  maxRetries: number
  nextRetryDelayMs: number | null
  retriesCompleted: number
}

function buildPriceRetryStatusText({
  failedCount,
  isCapped,
  isRetrying,
  maxRetries,
  nextRetryDelayMs,
  retriesCompleted,
}: PriceRetryStatusParams): string | null {
  if (isRetrying) {
    return `Auto-retrying failed quotes now (${retriesCompleted + 1}/${maxRetries})`
  }

  if (nextRetryDelayMs !== null && failedCount > 0) {
    const seconds = Math.ceil(nextRetryDelayMs / 1000)
    return `Retrying failed quotes in ${seconds}s (${retriesCompleted + 1}/${maxRetries})`
  }

  if (isCapped && failedCount > 0) {
    return 'Some quotes are still unavailable; auto-retry is paused until the normal 10-minute refresh.'
  }

  return null
}
