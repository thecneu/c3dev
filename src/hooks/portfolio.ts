import { type UseMutationResult, type UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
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
  deleteThemeGroup,
  fetchTickerTaxonomy,
  renameTheme,
  renameThemeGroup,
  updateTickerTaxonomy,
} from '@/api/taxonomy'
import {
  invalidateOwnerTickerTargets,
  invalidatePortfolioTargets,
  invalidateTickerTaxonomy,
  invalidateTickerTaxonomyAndWatchlist,
} from '@/hooks/portfolio-query-invalidation'
export { useImportOwnerRowsMutation, usePreviewOwnerImportMutation } from '@/hooks/portfolio-import-mutations'
export { useFailedPriceRetryCoordinator } from '@/hooks/use-failed-price-retry-coordinator'
import { type AccountType, type OwnerId } from '@/lib/model'
import { queryKeys } from '@/lib/query-keys'
import { normalizeTickerList } from '@/helpers/tickers'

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
  const normalizedTickers = normalizeTickerList(tickers)
  return useQuery<Record<string, PriceItem>, Error>({
    queryKey: queryKeys.prices(normalizedTickers),
    queryFn: () => fetchPrices(normalizedTickers),
    enabled: normalizedTickers.length > 0,
    staleTime: 600_000,
    refetchInterval: 600_000,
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
      invalidateTickerTaxonomy(queryClient)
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
      invalidateTickerTaxonomyAndWatchlist(queryClient)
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
      invalidateTickerTaxonomyAndWatchlist(queryClient)
    },
  })
}

export function useRenameThemeGroupMutation(): UseMutationResult<
  void,
  Error,
  { groupId: number; name: string }
> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { groupId: number; name: string }>({
    mutationFn: async ({ groupId, name }) => {
      await renameThemeGroup(groupId, name)
    },
    onSuccess: () => {
      invalidateTickerTaxonomyAndWatchlist(queryClient)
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
      invalidateTickerTaxonomyAndWatchlist(queryClient)
    },
  })
}

export function useDeleteThemeGroupMutation(): UseMutationResult<void, Error, { groupId: number }> {
  const queryClient = useQueryClient()

  return useMutation<void, Error, { groupId: number }>({
    mutationFn: async ({ groupId }) => {
      await deleteThemeGroup(groupId)
    },
    onSuccess: () => {
      invalidateTickerTaxonomyAndWatchlist(queryClient)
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
      invalidateTickerTaxonomyAndWatchlist(queryClient)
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
      invalidatePortfolioTargets(queryClient)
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
      invalidateOwnerTickerTargets(queryClient, variables.owner)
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
      invalidateOwnerTickerTargets(queryClient, variables.owner)
    },
  })
}
