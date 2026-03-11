import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { type UseMutationResult, type UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  type ImportOwnerPayload,
  type ImportPreviewResponse,
  type PortfolioSliceTarget,
  type PortfolioTargetsData,
  type PortfolioViewData,
  type PriceItem,
  type TickerTargetItem,
  type TickerTargetsData,
  type TickerTaxonomyData,
  type UpdateTickerTaxonomyPayload,
  type UpsertPortfolioTargetPayload,
  type UpsertTickerTargetPayload,
  type UpsertTickerTargetsBatchPayload,
} from '@/api/types'
import { importOwnerRows, previewOwnerImport } from '@/api/import'
import { fetchPortfolioView, fetchPrices } from '@/api/portfolio'
import { fetchPortfolioTargets, upsertPortfolioTarget } from '@/api/targets'
import {
  fetchTickerTargets,
  upsertTickerTarget,
  upsertTickerTargetsBatch,
} from '@/api/ticker-targets'
import {
  createTheme,
  createThemeGroup,
  deleteTheme,
  fetchTickerTaxonomy,
  renameTheme,
  updateTickerTaxonomy,
} from '@/api/taxonomy'
import {
  FAST_RETRY_DELAYS_MS,
  collectFailedSymbols,
  getFastRetryDelayMs,
  mergePriceMaps,
} from '@/lib/failed-price-retry'
import { type AccountType, type OwnerId } from '@/lib/model'
import { queryKeys } from '@/lib/query-keys'

export function usePortfolioViewQuery(): UseQueryResult<PortfolioViewData, Error> {
  return useQuery<PortfolioViewData, Error>({
    queryKey: queryKeys.portfolioView(),
    queryFn: fetchPortfolioView,
    staleTime: 30_000,
  })
}

export function useTickerTaxonomyQuery(): UseQueryResult<TickerTaxonomyData, Error> {
  return useQuery<TickerTaxonomyData, Error>({
    queryKey: queryKeys.tickerTaxonomy(),
    queryFn: fetchTickerTaxonomy,
    staleTime: 30_000,
  })
}

export function usePortfolioTargetsQuery(): UseQueryResult<PortfolioTargetsData, Error> {
  return useQuery<PortfolioTargetsData, Error>({
    queryKey: queryKeys.portfolioTargets(),
    queryFn: fetchPortfolioTargets,
    staleTime: 30_000,
  })
}

export function useTickerTargetsQuery(
  owner: OwnerId,
): UseQueryResult<TickerTargetsData, Error> {
  return useQuery<TickerTargetsData, Error>({
    queryKey: queryKeys.tickerTargets(owner),
    queryFn: () => fetchTickerTargets(owner),
    staleTime: 30_000,
  })
}

export function usePortfolioPricesQuery(
  tickers: string[],
): UseQueryResult<Record<string, PriceItem>, Error> {
  const normalizedTickers = normalizeTickers(tickers)
  return useQuery<Record<string, PriceItem>, Error>({
    queryKey: queryKeys.prices(normalizedTickers),
    queryFn: () => fetchPrices(normalizedTickers),
    enabled: normalizedTickers.length > 0,
    staleTime: 600_000,
    refetchInterval: 600_000,
  })
}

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
  const normalizedTickers = useMemo(() => normalizeTickers(tickers), [tickers])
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

export function usePreviewOwnerImportMutation(): UseMutationResult<
  ImportPreviewResponse,
  Error,
  ImportOwnerPayload
> {
  return useMutation<ImportPreviewResponse, Error, ImportOwnerPayload>({
    mutationFn: previewOwnerImport,
  })
}

export function useImportOwnerRowsMutation(): UseMutationResult<
  PortfolioViewData,
  Error,
  ImportOwnerPayload
> {
  const queryClient = useQueryClient()

  return useMutation<PortfolioViewData, Error, ImportOwnerPayload>({
    mutationFn: importOwnerRows,
    onSuccess: (nextView) => {
      queryClient.setQueryData(queryKeys.portfolioView(), nextView)
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
    },
  })
}

export function useUpdateTickerTaxonomyMutation(): UseMutationResult<
  void,
  Error,
  { ticker: string; payload: UpdateTickerTaxonomyPayload }
> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { ticker: string; payload: UpdateTickerTaxonomyPayload }>({
    mutationFn: async ({ ticker, payload }) => {
      await updateTickerTaxonomy(ticker, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
    },
  })
}

export function useCreateThemeMutation(): UseMutationResult<void, Error, { name: string }> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { name: string }>({
    mutationFn: async ({ name }) => {
      await createTheme(name)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

export function useCreateThemeGroupMutation(): UseMutationResult<
  void,
  Error,
  { themeId: number; name: string }
> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { themeId: number; name: string }>({
    mutationFn: async ({ themeId, name }) => {
      await createThemeGroup(themeId, name)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

export function useRenameThemeMutation(): UseMutationResult<
  void,
  Error,
  { themeId: number; name: string }
> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { themeId: number; name: string }>({
    mutationFn: async ({ themeId, name }) => {
      await renameTheme(themeId, name)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

export function useDeleteThemeMutation(): UseMutationResult<void, Error, { themeId: number }> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { themeId: number }>({
    mutationFn: async ({ themeId }) => {
      await deleteTheme(themeId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickerTaxonomy() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist() })
    },
  })
}

export function useUpsertPortfolioTargetMutation(): UseMutationResult<
  PortfolioSliceTarget,
  Error,
  {
    owner: OwnerId
    accountType: AccountType
    payload: UpsertPortfolioTargetPayload
  }
> {
  const queryClient = useQueryClient()

  return useMutation<
    PortfolioSliceTarget,
    Error,
    {
      owner: OwnerId
      accountType: AccountType
      payload: UpsertPortfolioTargetPayload
    }
  >({
    mutationFn: async ({ owner, accountType, payload }) => {
      return upsertPortfolioTarget(owner, accountType, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolioTargets() })
    },
  })
}

export function useUpsertTickerTargetMutation(): UseMutationResult<
  TickerTargetItem,
  Error,
  {
    owner: OwnerId
    accountType: AccountType
    ticker: string
    payload: UpsertTickerTargetPayload
  }
> {
  const queryClient = useQueryClient()

  return useMutation<
    TickerTargetItem,
    Error,
    {
      owner: OwnerId
      accountType: AccountType
      ticker: string
      payload: UpsertTickerTargetPayload
    }
  >({
    mutationFn: async ({ owner, accountType, ticker, payload }) => {
      return upsertTickerTarget(owner, accountType, ticker, payload)
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tickerTargets(variables.owner),
      })
    },
  })
}

export function useUpsertTickerTargetsBatchMutation(): UseMutationResult<
  TickerTargetsData,
  Error,
  {
    owner: OwnerId
    accountType: AccountType
    payload: UpsertTickerTargetsBatchPayload
  }
> {
  const queryClient = useQueryClient()

  return useMutation<
    TickerTargetsData,
    Error,
    {
      owner: OwnerId
      accountType: AccountType
      payload: UpsertTickerTargetsBatchPayload
    }
  >({
    mutationFn: async ({ owner, accountType, payload }) => {
      return upsertTickerTargetsBatch(owner, accountType, payload)
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tickerTargets(variables.owner),
      })
    },
  })
}

function normalizeTickers(tickers: string[]): string[] {
  return [...new Set(tickers.map((ticker) => ticker.trim().toUpperCase()).filter(Boolean))].sort()
}
