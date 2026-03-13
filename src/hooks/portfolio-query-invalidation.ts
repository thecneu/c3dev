import { type QueryClient } from '@tanstack/react-query'

import { type OwnerId } from '@/lib/model'
import { queryKeys } from '@/lib/query-keys'

export function invalidateTickerTaxonomy(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
}

export function invalidateWatchlist(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
}

export function invalidateTickerTaxonomyAndWatchlist(queryClient: QueryClient): void {
  invalidateTickerTaxonomy(queryClient)
  invalidateWatchlist(queryClient)
}

export function invalidatePortfolioTargets(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.portfolioTargets() })
}

export function invalidateOwnerTickerTargets(queryClient: QueryClient, owner: OwnerId): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTargets(owner) })
}
