import { useState } from 'react'

import { type CreateWatchlistItemPayload } from '@/api/types'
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
    pricesQuery,
    watchlistQuery,
  }
}
