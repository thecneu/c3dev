import { type PriceItem, type WatchlistItem } from '@/api/types'

import { WatchlistCard } from '@/components/portfolio/watchlist-card'
import { QueryError } from '@/components/query-error'
import { TaxonomySummary, TaxonomySummarySkeleton } from '@/components/taxonomy-summary'
import { type SidebarFilterId } from '@/lib/sidebar-taxonomy-filter'
import { type TaxonomyBreakdown } from '@/lib/taxonomy'

type PortfolioSidebarProps = {
  activeSidebarFilter: SidebarFilterId | null
  createWatchlistErrorMessage: string | null
  deleteWatchlistItemId: number | null
  isCreatingWatchlistItem: boolean
  isTaxonomyLoading: boolean
  isWatchlistLoading: boolean
  items: WatchlistItem[]
  onCreateWatchlistItem: (payload: { ticker: string }) => Promise<void>
  onDeleteWatchlistItem: (itemId: number) => Promise<void>
  onSidebarFilterChange: (next: SidebarFilterId | null) => void
  onTaxonomyRetry: () => void
  onWatchlistRetry: () => void
  pricesByTicker: Record<string, PriceItem>
  targetBreakdown: TaxonomyBreakdown
  taxonomyBreakdown: TaxonomyBreakdown
  taxonomyErrorMessage: string | null
  watchlistErrorMessage: string | null
}

export function PortfolioSidebar({
  activeSidebarFilter,
  createWatchlistErrorMessage,
  deleteWatchlistItemId,
  isCreatingWatchlistItem,
  isTaxonomyLoading,
  isWatchlistLoading,
  items,
  onCreateWatchlistItem,
  onDeleteWatchlistItem,
  onSidebarFilterChange,
  onTaxonomyRetry,
  onWatchlistRetry,
  pricesByTicker,
  targetBreakdown,
  taxonomyBreakdown,
  taxonomyErrorMessage,
  watchlistErrorMessage,
}: PortfolioSidebarProps) {
  return (
    <aside className="space-y-4">
      {isTaxonomyLoading ? <TaxonomySummarySkeleton /> : null}
      {taxonomyErrorMessage ? (
        <QueryError
          title="Failed to load taxonomy breakdown"
          message={taxonomyErrorMessage}
          onRetry={onTaxonomyRetry}
        />
      ) : null}
      {!isTaxonomyLoading && !taxonomyErrorMessage ? (
        <TaxonomySummary
          activeSidebarFilter={activeSidebarFilter}
          breakdown={taxonomyBreakdown}
          onSidebarFilterChange={onSidebarFilterChange}
          targetBreakdown={targetBreakdown}
        />
      ) : null}

      {watchlistErrorMessage ? (
        <QueryError
          title="Failed to load watchlist"
          message={watchlistErrorMessage}
          onRetry={onWatchlistRetry}
        />
      ) : null}

      {!watchlistErrorMessage ? (
        <WatchlistCard
          createErrorMessage={createWatchlistErrorMessage}
          deleteItemId={deleteWatchlistItemId}
          isCreating={isCreatingWatchlistItem}
          isLoading={isWatchlistLoading}
          items={items}
          onCreate={onCreateWatchlistItem}
          onDelete={onDeleteWatchlistItem}
          pricesByTicker={pricesByTicker}
        />
      ) : null}
    </aside>
  )
}
