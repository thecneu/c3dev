import { useState } from 'react'

import { type CreateWatchlistItemPayload } from '@/api/types'
import { useFailedPriceRetryCoordinator } from '@/hooks/portfolio'
import {
  useCreateWatchlistItemMutation,
  useDeleteWatchlistItemMutation,
  useWatchlistItemsQuery,
  useWatchlistPricesQuery,
} from '@/hooks/use-watchlist'

export function useWatchlistWorkspace() {
  const [pendingDeleteItemId, setPendingDeleteItemId] = useState<number | null>(null)

  const watchlistQuery = useWatchlistItemsQuery()
  const createWatchlistItemMutation = useCreateWatchlistItemMutation()
  const deleteWatchlistItemMutation = useDeleteWatchlistItemMutation()
  const pricesQuery = useWatchlistPricesQuery(watchlistQuery.data?.items ?? [])
  const tickers = (watchlistQuery.data?.items ?? []).map((item) => item.ticker)
  const failedPriceRetry = useFailedPriceRetryCoordinator({
    tickers,
    prices: pricesQuery.data,
    isBaseFetching: pricesQuery.isFetching,
    baseDataUpdatedAt: pricesQuery.dataUpdatedAt,
  })

  async function handleCreateWatchlistItem(payload: CreateWatchlistItemPayload): Promise<void> {
    await createWatchlistItemMutation.mutateAsync(payload)
  }

  async function handleDeleteWatchlistItem(itemId: number): Promise<void> {
    setPendingDeleteItemId(itemId)
    try {
      await deleteWatchlistItemMutation.mutateAsync({ itemId })
    } finally {
      setPendingDeleteItemId(null)
    }
  }

  return {
    createWatchlistItemMutation,
    deleteWatchlistItemMutation,
    handleCreateWatchlistItem,
    handleDeleteWatchlistItem,
    pendingDeleteItemId,
    pricesByTicker: failedPriceRetry.prices ?? pricesQuery.data ?? {},
    pricesQuery,
    watchlistQuery,
  }
}
