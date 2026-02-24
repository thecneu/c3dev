import { type AccountType, type OwnerId } from '@/lib/model'

import { fetchJson } from './client'
import { parseTickerTargetItem, parseTickerTargetsData } from './parsers'
import {
  type TickerTargetItem,
  type TickerTargetsData,
  type UpsertTickerTargetPayload,
  type UpsertTickerTargetsBatchPayload,
} from './types'

export async function fetchTickerTargets(owner: OwnerId): Promise<TickerTargetsData> {
  return parseTickerTargetsData(await fetchJson(`/api/ticker-targets/${owner}`))
}

export async function upsertTickerTarget(
  owner: OwnerId,
  accountType: AccountType,
  ticker: string,
  payload: UpsertTickerTargetPayload,
): Promise<TickerTargetItem> {
  return parseTickerTargetItem(
    await fetchJson(`/api/ticker-targets/${owner}/${accountType}/${encodeURIComponent(ticker)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  )
}

export async function upsertTickerTargetsBatch(
  owner: OwnerId,
  accountType: AccountType,
  payload: UpsertTickerTargetsBatchPayload,
): Promise<TickerTargetsData> {
  return parseTickerTargetsData(
    await fetchJson(`/api/ticker-targets/${owner}/${accountType}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  )
}
