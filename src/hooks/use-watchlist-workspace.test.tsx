import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { type PriceItem, type WatchlistItem } from '@/api/types'

import { useWatchlistWorkspace } from './use-watchlist-workspace'

const {
  fetchPrices,
  useCreateWatchlistItemMutation,
  useDeleteWatchlistItemMutation,
  useWatchlistItemsQuery,
  useWatchlistPricesQuery,
} = vi.hoisted(() => ({
  fetchPrices: vi.fn(),
  useCreateWatchlistItemMutation: vi.fn(),
  useDeleteWatchlistItemMutation: vi.fn(),
  useWatchlistItemsQuery: vi.fn(),
  useWatchlistPricesQuery: vi.fn(),
}))

vi.mock('@/api/portfolio', () => ({
  fetchPrices,
}))

vi.mock('@/hooks/use-watchlist', () => ({
  useCreateWatchlistItemMutation,
  useDeleteWatchlistItemMutation,
  useWatchlistItemsQuery,
  useWatchlistPricesQuery,
}))

const ERROR_PRICE: PriceItem = {
  symbol: 'RKLB',
  price: null,
  dayChangePercent: null,
  asOfIso: null,
  source: 'error',
  error: 'quote failed',
}

const LIVE_PRICE: PriceItem = {
  symbol: 'RKLB',
  price: 19.42,
  dayChangePercent: 3.5,
  asOfIso: '2026-03-11T00:00:00Z',
  source: 'live',
  error: null,
}

const ITEMS: WatchlistItem[] = [
  {
    id: 10,
    ticker: 'RKLB',
    themeId: null,
    themeName: null,
    groupId: null,
    groupName: null,
  },
]

describe('useWatchlistWorkspace', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    fetchPrices.mockReset()
    useCreateWatchlistItemMutation.mockReturnValue({
      mutateAsync: vi.fn(),
    })
    useDeleteWatchlistItemMutation.mockReturnValue({
      mutateAsync: vi.fn(),
    })
    useWatchlistItemsQuery.mockReturnValue({
      data: { items: ITEMS },
    })
    useWatchlistPricesQuery.mockReturnValue({
      data: { RKLB: ERROR_PRICE },
      isFetching: false,
      dataUpdatedAt: 1,
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('refreshes watchlist prices when a quote is in error state', async () => {
    fetchPrices.mockResolvedValue({
      RKLB: LIVE_PRICE,
    })

    const { result } = renderHook(() => useWatchlistWorkspace())

    expect(result.current.pricesByTicker.RKLB?.source).toBe('error')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })

    expect(fetchPrices).toHaveBeenCalledWith(['RKLB'])
    expect(result.current.pricesByTicker.RKLB?.source).toBe('live')
    expect(result.current.pricesByTicker.RKLB?.price).toBe(19.42)
  })
})
