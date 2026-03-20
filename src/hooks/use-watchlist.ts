import { useMemo } from 'react'

import {
  type UseMutationResult,
  type UseQueryResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { fetchPrices } from '@/api/portfolio'
import {
  createWatchlistItem,
  deleteWatchlistItem,
  fetchWatchlist,
  updateWatchlistItem,
} from '@/api/watchlist'
import {
  type CreateWatchlistItemPayload,
  type PriceItem,
  type UpdateWatchlistItemPayload,
  type WatchlistItem,
  type WatchlistItemsData,
} from '@/api/types'
import { queryKeys } from '@/lib/query-keys'

export function useWatchlistItemsQuery(): UseQueryResult<WatchlistItemsData, Error> {
  return useQuery<WatchlistItemsData, Error>({
    queryKey: queryKeys.watchlist(),
    queryFn: fetchWatchlist,
    staleTime: 30_000,
  })
}

export function useWatchlistPricesQuery(
  items: WatchlistItem[],
): UseQueryResult<Record<string, PriceItem>, Error> {
  const normalizedTickers = useMemo(
    () => normalizeTickers(items.map((item) => item.ticker)),
    [items],
  )

  return useQuery<Record<string, PriceItem>, Error>({
    queryKey: queryKeys.prices(normalizedTickers),
    queryFn: () => fetchPrices(normalizedTickers),
    enabled: normalizedTickers.length > 0,
    staleTime: 600_000,
    refetchInterval: 600_000,
  })
}

export function useCreateWatchlistItemMutation(): UseMutationResult<
  WatchlistItem,
  Error,
  CreateWatchlistItemPayload
> {
  const queryClient = useQueryClient()

  return useMutation<WatchlistItem, Error, CreateWatchlistItemPayload>({
    mutationFn: createWatchlistItem,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

export function useUpdateWatchlistItemMutation(): UseMutationResult<
  WatchlistItem,
  Error,
  { itemId: number; payload: UpdateWatchlistItemPayload }
> {
  const queryClient = useQueryClient()

  return useMutation<WatchlistItem, Error, { itemId: number; payload: UpdateWatchlistItemPayload }>({
    mutationFn: async ({ itemId, payload }) => updateWatchlistItem(itemId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

export function useDeleteWatchlistItemMutation(): UseMutationResult<void, Error, { itemId: number }> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { itemId: number }>({
    mutationFn: async ({ itemId }) => {
      await deleteWatchlistItem(itemId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

function normalizeTickers(tickers: string[]): string[] {
  return [...new Set(tickers.map((ticker) => ticker.trim().toUpperCase()).filter(Boolean))].sort()
}
