import { type PriceItem } from '@/adapters/backend-api'

export const FAST_RETRY_DELAYS_MS = [10_000, 15_000, 45_000, 60_000] as const

export function getFastRetryDelayMs(retriesCompleted: number): number | null {
  return FAST_RETRY_DELAYS_MS[retriesCompleted] ?? null
}

export function collectFailedSymbols(
  symbols: string[],
  prices: Record<string, PriceItem> | undefined,
): string[] {
  if (!prices) {
    return []
  }

  return symbols.filter((symbol) => prices[symbol]?.source === 'error')
}

export function mergePriceMaps(
  base: Record<string, PriceItem> | undefined,
  overrides: Record<string, PriceItem> | undefined,
): Record<string, PriceItem> {
  if (!base && !overrides) {
    return {}
  }
  if (!base) {
    return { ...overrides }
  }
  if (!overrides) {
    return { ...base }
  }
  return {
    ...base,
    ...overrides,
  }
}
