import { type UseMutationResult, useMutation, useQueryClient } from '@tanstack/react-query'

import { importOwnerRows, previewOwnerImport } from '@/api/import'
import { type ImportOwnerPayload, type ImportPreviewResponse, type PortfolioViewData } from '@/api/types'
import { invalidateTickerTaxonomy } from '@/hooks/portfolio-query-invalidation'
import { queryKeys } from '@/lib/query-keys'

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
      invalidateTickerTaxonomy(queryClient)
    },
  })
}
