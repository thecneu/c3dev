import { fetchJson } from './client'
import { parseWatchlistItem, parseWatchlistItemsData } from './parsers'
import {
  type CreateWatchlistItemPayload,
  type UpdateWatchlistItemPayload,
  type WatchlistItem,
  type WatchlistItemsData,
} from './types'

export async function fetchWatchlist(): Promise<WatchlistItemsData> {
  return parseWatchlistItemsData(await fetchJson('/api/watchlist'))
}

export async function createWatchlistItem(
  payload: CreateWatchlistItemPayload,
): Promise<WatchlistItem> {
  return parseWatchlistItem(
    await fetchJson('/api/watchlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  )
}

export async function updateWatchlistItem(
  itemId: number,
  payload: UpdateWatchlistItemPayload,
): Promise<WatchlistItem> {
  return parseWatchlistItem(
    await fetchJson(`/api/watchlist/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  )
}

export async function deleteWatchlistItem(itemId: number): Promise<void> {
  await fetchJson(`/api/watchlist/${itemId}`, {
    method: 'DELETE',
  })
}
