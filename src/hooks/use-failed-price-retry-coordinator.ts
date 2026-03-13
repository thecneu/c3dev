import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { type PriceItem } from '@/api/types'
import { fetchPrices } from '@/api/portfolio'
import {
  FAST_RETRY_DELAYS_MS,
  collectFailedSymbols,
  getFastRetryDelayMs,
  mergePriceMaps,
} from '@/lib/failed-price-retry'
import { normalizeTickerList } from '@/helpers/tickers'

type FailedPriceRetryCoordinatorParams = {
  tickers: string[]
  prices: Record<string, PriceItem> | undefined
  isBaseFetching: boolean
  baseDataUpdatedAt: number
}

type FailedPriceRetryCoordinatorState = {
  prices: Record<string, PriceItem> | undefined
  failedSymbols: string[]
  failedCount: number
  isRetrying: boolean
  retriesCompleted: number
  maxRetries: number
  nextRetryDelayMs: number | null
  isCapped: boolean
  retryFailedNow: () => Promise<void>
}

export function useFailedPriceRetryCoordinator({
  tickers,
  prices,
  isBaseFetching,
  baseDataUpdatedAt,
}: FailedPriceRetryCoordinatorParams): FailedPriceRetryCoordinatorState {
  const normalizedTickers = useMemo(() => normalizeTickerList(tickers), [tickers])
  const tickersSignature = normalizedTickers.join(',')

  const [retryOverrides, setRetryOverrides] = useState<Record<string, PriceItem>>({})
  const [isRetrying, setIsRetrying] = useState(false)
  const [retriesCompleted, setRetriesCompleted] = useState(0)
  const [nextRetryDelayMs, setNextRetryDelayMs] = useState<number | null>(null)
  const [isCapped, setIsCapped] = useState(false)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearRetryTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const effectivePrices = useMemo(() => {
    const merged = mergePriceMaps(prices, retryOverrides)
    if (Object.keys(merged).length === 0) {
      return undefined
    }
    return merged
  }, [prices, retryOverrides])

  const failedSymbols = useMemo(
    () => collectFailedSymbols(normalizedTickers, effectivePrices),
    [normalizedTickers, effectivePrices],
  )

  const runFailedRetry = useCallback(async (symbols: string[]): Promise<void> => {
    if (symbols.length === 0) {
      return
    }

    setIsRetrying(true)
    setNextRetryDelayMs(null)
    try {
      const refreshed = await fetchPrices(symbols)
      setRetryOverrides((current) => mergePriceMaps(current, refreshed))
    } catch {
      // Keep current failed symbols and continue backoff flow on transient errors.
    } finally {
      setIsRetrying(false)
      setRetriesCompleted((current) => current + 1)
    }
  }, [])

  const retryFailedNow = useCallback(async (): Promise<void> => {
    if (failedSymbols.length === 0 || isRetrying) {
      return
    }

    clearRetryTimer()
    setIsCapped(false)
    setRetriesCompleted(0)
    await runFailedRetry(failedSymbols)
  }, [clearRetryTimer, failedSymbols, isRetrying, runFailedRetry])

  useEffect(() => {
    clearRetryTimer()
    setRetryOverrides({})
    setIsRetrying(false)
    setRetriesCompleted(0)
    setNextRetryDelayMs(null)
    setIsCapped(false)
  }, [baseDataUpdatedAt, clearRetryTimer, tickersSignature])

  useEffect(() => {
    if (failedSymbols.length === 0) {
      clearRetryTimer()
      setRetriesCompleted(0)
      setNextRetryDelayMs(null)
      setIsCapped(false)
      return
    }

    if (isBaseFetching || isRetrying || isCapped) {
      clearRetryTimer()
      setNextRetryDelayMs(null)
      return
    }

    if (timerRef.current !== null) {
      return
    }

    const delay = getFastRetryDelayMs(retriesCompleted)
    if (delay === null) {
      setIsCapped(true)
      setNextRetryDelayMs(null)
      return
    }

    setNextRetryDelayMs(delay)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void runFailedRetry(failedSymbols)
    }, delay)
  }, [
    clearRetryTimer,
    failedSymbols,
    isBaseFetching,
    isCapped,
    isRetrying,
    retriesCompleted,
    runFailedRetry,
  ])

  useEffect(() => {
    return () => {
      clearRetryTimer()
    }
  }, [clearRetryTimer])

  return {
    prices: effectivePrices,
    failedSymbols,
    failedCount: failedSymbols.length,
    isRetrying,
    retriesCompleted,
    maxRetries: FAST_RETRY_DELAYS_MS.length,
    nextRetryDelayMs,
    isCapped,
    retryFailedNow,
  }
}

export type { FailedPriceRetryCoordinatorState }
