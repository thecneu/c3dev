import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'

import { usePortfolioFilterUrlState } from '@/adapters/portfolio-filter-url'
import {
  useFailedPriceRetryCoordinator,
  usePortfolioPricesQuery,
  usePortfolioViewQuery,
  useTickerTaxonomyQuery,
} from '@/adapters/portfolio-hooks'
import { HoldingsTable } from '@/components/holdings-table/holdings-table'
import { OwnerSummary } from '@/components/owner-summary/owner-summary'
import { PortfolioFilters } from '@/components/portfolio-filters/portfolio-filters'
import { PortfolioLoadingSkeleton } from '@/components/portfolio-loading-skeleton/portfolio-loading-skeleton'
import { QueryError } from '@/components/query-error/query-error'
import { TaxonomySummary, TaxonomySummarySkeleton } from '@/components/taxonomy-summary/taxonomy-summary'
import { Button } from '@/components/ui/button'
import { GearIcon } from '@/components/ui/gear-icon'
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
      [...new Set(positions.filter((position) => !position.isCash).map((position) => position.ticker))].sort(),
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

  const priceStats = useMemo(() => {
    const entries = Object.values(failedPriceRetry.prices ?? {})
    return {
      live: entries.filter((entry) => entry.source === 'live').length,
      stale: entries.filter((entry) => entry.source === 'stale').length,
      error: entries.filter((entry) => entry.source === 'error').length,
      total: entries.length,
    }
  }, [failedPriceRetry.prices])

  const priceRetryStatusText = useMemo(() => {
    if (failedPriceRetry.isRetrying) {
      return `Auto-retrying failed quotes now (${failedPriceRetry.retriesCompleted + 1}/${failedPriceRetry.maxRetries})`
    }

    if (failedPriceRetry.nextRetryDelayMs !== null && failedPriceRetry.failedCount > 0) {
      const seconds = Math.ceil(failedPriceRetry.nextRetryDelayMs / 1000)
      return `Retrying failed quotes in ${seconds}s (${failedPriceRetry.retriesCompleted + 1}/${failedPriceRetry.maxRetries})`
    }

    if (failedPriceRetry.isCapped && failedPriceRetry.failedCount > 0) {
      return 'Some quotes are still unavailable; auto-retry is paused until the normal 10-minute refresh.'
    }

    return null
  }, [
    failedPriceRetry.failedCount,
    failedPriceRetry.isCapped,
    failedPriceRetry.isRetrying,
    failedPriceRetry.maxRetries,
    failedPriceRetry.nextRetryDelayMs,
    failedPriceRetry.retriesCompleted,
  ])
  const { retryFailedNow } = failedPriceRetry

  const handlePortfolioRetry = useCallback(() => {
    void portfolioViewQuery.refetch()
  }, [portfolioViewQuery])

  const handlePricesRetry = useCallback(() => {
    void pricesQuery.refetch()
  }, [pricesQuery])

  const handleTickerTaxonomyRetry = useCallback(() => {
    void tickerTaxonomyQuery.refetch()
  }, [tickerTaxonomyQuery])

  const handleRetryFailedQuotes = useCallback(() => {
    void retryFailedNow()
  }, [retryFailedNow])

  return (
    <main className='mx-auto max-w-6xl space-y-5 px-4 py-5'>
      <header className='space-y-1'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-xl font-semibold'>Phase 0.2 - Portfolio Workspace</h1>
          <div className='flex items-center gap-2'>
            <Button asChild size='sm' variant='outline'>
              <Link to='/design-v0'>Open V0 Design Baseline</Link>
            </Button>
            <Button asChild size='sm' variant='outline'>
              <Link aria-label='Open tagging workspace' to='/tagging'>
                <GearIcon />
              </Link>
            </Button>
          </div>
        </div>
        <p className='text-sm text-muted-foreground'>
          Portfolio view with owner/account filters and live-or-stale quote context.
        </p>
      </header>

      {portfolioViewQuery.isLoading ? <PortfolioLoadingSkeleton /> : null}

      {portfolioViewQuery.error ? (
        <QueryError
          title='Failed to load portfolio view'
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
              title='Failed to load taxonomy breakdown'
              message={tickerTaxonomyQuery.error.message}
              onRetry={handleTickerTaxonomyRetry}
            />
          ) : null}

          {!tickerTaxonomyQuery.isLoading && !tickerTaxonomyQuery.error ? (
            <TaxonomySummary breakdown={taxonomyBreakdown} />
          ) : null}

          {tickers.length > 0 ? (
            <section className='rounded-md border border-border p-3 text-sm text-muted-foreground'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <p>
                  Prices ({priceStats.total}): live {priceStats.live}, stale {priceStats.stale}, errors {priceStats.error}
                  {pricesQuery.isFetching ? ' - refreshing...' : null}
                  {priceRetryStatusText ? ` - ${priceRetryStatusText}` : null}
                </p>
                {failedPriceRetry.failedCount > 0 ? (
                  <Button
                    disabled={failedPriceRetry.isRetrying}
                    onClick={handleRetryFailedQuotes}
                    size='sm'
                    type='button'
                    variant='outline'
                  >
                    {failedPriceRetry.isRetrying ? 'Retrying failed...' : 'Retry failed now'}
                  </Button>
                ) : null}
              </div>
            </section>
          ) : null}

          {pricesQuery.error ? (
            <QueryError
              title='Failed to load prices'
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
