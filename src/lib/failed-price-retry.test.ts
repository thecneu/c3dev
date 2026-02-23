import { describe, expect, it } from 'vitest'

import { type PriceItem } from '@/adapters/backend-api'

import {
  FAST_RETRY_DELAYS_MS,
  collectFailedSymbols,
  getFastRetryDelayMs,
  mergePriceMaps,
} from './failed-price-retry'

const LIVE: PriceItem = {
  symbol: 'AAPL',
  price: 200,
  dayChangePercent: 1.2,
  asOfIso: '2026-02-23T00:00:00Z',
  source: 'live',
  error: null,
}

const ERROR: PriceItem = {
  symbol: 'MSFT',
  price: null,
  dayChangePercent: null,
  asOfIso: null,
  source: 'error',
  error: 'boom',
}

describe('failed price retry utils', () => {
  it('returns configured fast retry delays and null after max attempts', () => {
    expect(FAST_RETRY_DELAYS_MS).toEqual([10_000, 15_000, 45_000, 60_000])
    expect(getFastRetryDelayMs(0)).toBe(10_000)
    expect(getFastRetryDelayMs(1)).toBe(15_000)
    expect(getFastRetryDelayMs(2)).toBe(45_000)
    expect(getFastRetryDelayMs(3)).toBe(60_000)
    expect(getFastRetryDelayMs(4)).toBeNull()
  })

  it('collects failed symbols in the same ticker order', () => {
    const prices: Record<string, PriceItem> = {
      AAPL: LIVE,
      MSFT: ERROR,
      NVDA: {
        ...ERROR,
        symbol: 'NVDA',
      },
    }

    expect(collectFailedSymbols(['AAPL', 'MSFT', 'NVDA'], prices)).toEqual(['MSFT', 'NVDA'])
  })

  it('merges retry results over existing base prices', () => {
    const merged = mergePriceMaps(
      {
        AAPL: LIVE,
        MSFT: ERROR,
      },
      {
        MSFT: {
          symbol: 'MSFT',
          price: 400,
          dayChangePercent: 0.4,
          asOfIso: '2026-02-23T01:00:00Z',
          source: 'live',
          error: null,
        },
      },
    )

    expect(merged.AAPL).toEqual(LIVE)
    expect(merged.MSFT?.source).toBe('live')
    expect(merged.MSFT?.price).toBe(400)
  })
})
