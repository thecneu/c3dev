import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { type PriceItem, type WatchlistItem } from '@/api/types'
import { HoldingsTable } from '@/components/portfolio/holdings-table'
import { OwnerSummary } from '@/components/portfolio/owner-summary'
import { PortfolioFilters } from '@/components/portfolio/portfolio-filters'
import { PortfolioLoadingSkeleton } from '@/components/portfolio/portfolio-loading-skeleton'
import { PortfolioSidebar } from '@/components/portfolio/portfolio-sidebar'
import { QueryError } from '@/components/query-error'
import { Button } from '@/components/ui/button'
import { GearIcon } from '@/components/ui/gear-icon'
import { RetryIcon } from '@/components/ui/retry-icon'
import { usePortfolioFilterUrlState } from '@/helpers/portfolio-filter-url'
import { buildTableDisplayRows, sumRowsTotalDollar } from '@/helpers/holdings-sidebar-filter'
import { buildSliceTotalsFromOwnerSummary, buildTickerTargetDollarByTicker } from '@/helpers/portfolio-targets'
import {
  useFailedPriceRetryCoordinator,
  usePortfolioPricesQuery,
  usePortfolioViewQuery,
  useTickerTargetsQuery,
  useTickerTaxonomyQuery,
} from '@/hooks/portfolio'
import {
  type PortfolioPosition,
  buildAggregatedTableRows,
  buildOwnerSummary,
} from '@/lib/portfolio-view'
import {
  buildHoldingsLeadPercentByTicker,
  buildHoldingsTargetPercentOfContextByTicker,
} from '@/lib/holdings-theme-context'
import { rowMatchesSidebarFilter } from '@/lib/sidebar-taxonomy-filter'
import {
  buildTargetTaxonomyBreakdown,
  buildTaxonomyBreakdown,
  indexTickerTaxonomyByTicker,
} from '@/lib/taxonomy'
import { useWatchlistWorkspace } from '@/hooks/use-watchlist-workspace'
const EMPTY_POSITIONS: PortfolioPosition[] = []
const EMPTY_WATCHLIST_ITEMS: WatchlistItem[] = []
const EMPTY_WATCHLIST_PRICES: Record<string, PriceItem> = {}

export function HomePage() {
  const {
    selectedOwners,
    selectedAccounts,
    sidebarFilter,
    tableSort,
    setSelectedOwners,
    setSelectedAccounts,
    setSidebarFilter,
    setTableSort,
  } = usePortfolioFilterUrlState()

  const portfolioViewQuery = usePortfolioViewQuery()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()
  const watchlistWorkspace = useWatchlistWorkspace()
  const meTickerTargetsQuery = useTickerTargetsQuery('me')
  const wifeTickerTargetsQuery = useTickerTargetsQuery('wife')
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
  const taxonomyByTicker = useMemo(
    () => indexTickerTaxonomyByTicker(tickerTaxonomyQuery.data?.tickers ?? []),
    [tickerTaxonomyQuery.data?.tickers],
  )
  const sidebarMatchedRows = useMemo(() => {
    if (!sidebarFilter) {
      return tableRowsResult.rows
    }

    return tableRowsResult.rows.filter((row) =>
      rowMatchesSidebarFilter({
        filterId: sidebarFilter,
        row,
        taxonomy: taxonomyByTicker[row.ticker],
      }),
    )
  }, [sidebarFilter, tableRowsResult.rows, taxonomyByTicker])
  const tableDisplayRows = useMemo(
    () => buildTableDisplayRows({ baseRows: tableRowsResult.rows, sidebarMatchedRows, sidebarFilter }),
    [sidebarFilter, sidebarMatchedRows, tableRowsResult.rows],
  )
  const tableSelectedTotalDollar = sumRowsTotalDollar(tableDisplayRows)
  const filteredHoldingsTotalDollar = sidebarFilter ? sumRowsTotalDollar(sidebarMatchedRows) : 0
  const leadingPercentByTicker = useMemo(
    () =>
      buildHoldingsLeadPercentByTicker({
        rows: tableDisplayRows,
        taxonomyByTicker,
      }),
    [tableDisplayRows, taxonomyByTicker],
  )
  const targetDollarByTickerRaw = useMemo(
    () => {
      const allTickerTargets = [
        ...(meTickerTargetsQuery.data?.targets ?? []),
        ...(wifeTickerTargetsQuery.data?.targets ?? []),
      ]

      return buildTickerTargetDollarByTicker({
        sliceTotals: buildSliceTotalsFromOwnerSummary(ownerSummary),
        tickerTargets: allTickerTargets,
        selectedOwners,
        selectedAccounts,
      })
    },
    [
      meTickerTargetsQuery.data?.targets,
      ownerSummary,
      selectedAccounts,
      selectedOwners,
      wifeTickerTargetsQuery.data?.targets,
    ],
  )
  const targetDollarByTicker = useMemo(
    () =>
      tableDisplayRows.reduce<Record<string, number>>((accumulator, row) => {
        accumulator[row.ticker] = targetDollarByTickerRaw[row.ticker.toUpperCase()] ?? 0
        return accumulator
      }, {}),
    [tableDisplayRows, targetDollarByTickerRaw],
  )
  const targetPercentOfSelectedByTicker = useMemo(
    () =>
      tableDisplayRows.reduce<Record<string, number>>((accumulator, row) => {
        const targetDollar = targetDollarByTicker[row.ticker] ?? 0
        accumulator[row.ticker] =
          tableSelectedTotalDollar > 0 ? targetDollar / tableSelectedTotalDollar : 0
        return accumulator
      }, {}),
    [tableDisplayRows, tableSelectedTotalDollar, targetDollarByTicker],
  )
  const targetPercentOfContextByTicker = useMemo(
    () =>
      buildHoldingsTargetPercentOfContextByTicker({
        rows: tableDisplayRows,
        taxonomyByTicker,
        targetDollarByTicker: targetDollarByTickerRaw,
      }),
    [tableDisplayRows, targetDollarByTickerRaw, taxonomyByTicker],
  )
  const taxonomyBreakdown = useMemo(
    () =>
      buildTaxonomyBreakdown({
        rows: sidebarMatchedRows,
        taxonomyByTicker,
      }),
    [sidebarMatchedRows, taxonomyByTicker],
  )
  const targetTaxonomyBreakdown = useMemo(
    () =>
      buildTargetTaxonomyBreakdown({
        rows: sidebarMatchedRows,
        taxonomyByTicker,
        targetDollarByTicker: targetDollarByTickerRaw,
      }),
    [sidebarMatchedRows, targetDollarByTickerRaw, taxonomyByTicker],
  )

  const handlePortfolioRetry = useCallback(() => {
    void portfolioViewQuery.refetch()
  }, [portfolioViewQuery])
  const handleTickerTaxonomyRetry = useCallback(() => {
    void tickerTaxonomyQuery.refetch()
  }, [tickerTaxonomyQuery])
  const handleWatchlistRetry = useCallback(() => {
    void watchlistWorkspace.watchlistQuery.refetch()
    void watchlistWorkspace.pricesQuery.refetch()
  }, [watchlistWorkspace])
  const handleForceRetryQuotes = useCallback(() => {
    void failedPriceRetry.retryFailedNow()
  }, [failedPriceRetry])
  const canForceRetryQuotes =
    failedPriceRetry.isCapped && failedPriceRetry.failedCount > 0
  const watchlistItems = watchlistWorkspace.watchlistQuery.data?.items ?? EMPTY_WATCHLIST_ITEMS
  const watchlistPrices = watchlistWorkspace.pricesQuery.data ?? EMPTY_WATCHLIST_PRICES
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
          <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_25rem]">
            <HoldingsTable
              filteredHoldingsTotalDollar={filteredHoldingsTotalDollar}
              isSidebarFilterActive={sidebarFilter !== null}
              leadingPercentByTicker={leadingPercentByTicker}
              onSortChange={setTableSort}
              rows={tableDisplayRows}
              selectedTotalDollar={tableSelectedTotalDollar}
              sort={tableSort}
              taxonomyByTicker={taxonomyByTicker}
              targetDollarByTicker={targetDollarByTicker}
              targetPercentOfContextByTicker={targetPercentOfContextByTicker}
              targetPercentOfSelectedByTicker={targetPercentOfSelectedByTicker}
            />
            <PortfolioSidebar
              activeSidebarFilter={sidebarFilter}
              createWatchlistErrorMessage={watchlistWorkspace.createWatchlistItemMutation.error?.message ?? null}
              deleteWatchlistItemId={watchlistWorkspace.pendingDeleteItemId}
              isCreatingWatchlistItem={watchlistWorkspace.createWatchlistItemMutation.isPending}
              isTaxonomyLoading={tickerTaxonomyQuery.isLoading}
              isWatchlistLoading={watchlistWorkspace.watchlistQuery.isLoading}
              items={watchlistItems}
              onCreateWatchlistItem={watchlistWorkspace.handleCreateWatchlistItem}
              onDeleteWatchlistItem={watchlistWorkspace.handleDeleteWatchlistItem}
              onSidebarFilterChange={setSidebarFilter}
              onTaxonomyRetry={handleTickerTaxonomyRetry}
              onWatchlistRetry={handleWatchlistRetry}
              pricesByTicker={watchlistPrices}
              targetBreakdown={targetTaxonomyBreakdown}
              taxonomyBreakdown={taxonomyBreakdown}
              taxonomyErrorMessage={tickerTaxonomyQuery.error?.message ?? null}
              watchlistErrorMessage={
                watchlistWorkspace.watchlistQuery.error?.message ??
                watchlistWorkspace.pricesQuery.error?.message ??
                null
              }
            />
          </section>
        </>
      ) : null}
    </main>
  )
}
