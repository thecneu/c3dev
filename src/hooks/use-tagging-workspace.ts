import { useState } from 'react'

import {
  type BackendImportedHoldingRow,
  type ImportOwnerPayload,
  type ImportPreviewResponse,
  type UpdateTickerTaxonomyPayload,
} from '@/api/types'
import {
  useCreateThemeMutation,
  useDeleteThemeMutation,
  useImportOwnerRowsMutation,
  usePreviewOwnerImportMutation,
  useRenameThemeMutation,
  useTickerTaxonomyQuery,
  useUpdateTickerTaxonomyMutation,
} from '@/hooks/portfolio'
import { importHoldingsCsv } from '@/lib/csv'
import { type OwnerId } from '@/lib/model'

type PendingPreviewState = {
  payload: ImportOwnerPayload
  preview: ImportPreviewResponse
  rowWarnings: string[]
}

type ThemeAction = 'create' | 'rename' | 'delete'

export function useTaggingWorkspace() {
  const [lastWarnings, setLastWarnings] = useState<string[]>([])
  const [pendingPreview, setPendingPreview] = useState<PendingPreviewState | null>(null)
  const [pendingTicker, setPendingTicker] = useState<string | null>(null)
  const [pendingThemeId, setPendingThemeId] = useState<number | null>(null)
  const [pendingThemeAction, setPendingThemeAction] = useState<ThemeAction | null>(null)

  const previewMutation = usePreviewOwnerImportMutation()
  const importMutation = useImportOwnerRowsMutation()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()
  const updateTickerTaxonomyMutation = useUpdateTickerTaxonomyMutation()
  const createThemeMutation = useCreateThemeMutation()
  const renameThemeMutation = useRenameThemeMutation()
  const deleteThemeMutation = useDeleteThemeMutation()

  async function handlePreview(owner: OwnerId, file: File): Promise<void> {
    const csvText = await file.text()
    const parsed = importHoldingsCsv({ owner, fileName: file.name, csvText })

    const payload: ImportOwnerPayload = {
      owner,
      sourceFileName: file.name,
      importedAtIso: new Date().toISOString(),
      rows: parsed.rows.map<BackendImportedHoldingRow>((row) => ({
        ticker: row.ticker,
        taxShares: row.taxShares,
        tradShares: row.tradShares,
        rothShares: row.rothShares,
        taxCash: row.taxCash,
        tradCash: row.tradCash,
        rothCash: row.rothCash,
      })),
    }

    const preview = await previewMutation.mutateAsync(payload)
    setPendingPreview({
      payload,
      preview,
      rowWarnings: parsed.rowWarnings,
    })
  }

  async function handleConfirmImport(): Promise<void> {
    if (!pendingPreview) {
      return
    }

    await importMutation.mutateAsync(pendingPreview.payload)
    setLastWarnings(pendingPreview.rowWarnings)
    setPendingPreview(null)
  }

  function handleCancelPreview(): void {
    setPendingPreview(null)
  }

  async function handleSaveTickerTaxonomy(
    ticker: string,
    payload: UpdateTickerTaxonomyPayload,
  ): Promise<void> {
    setPendingTicker(ticker)
    try {
      await updateTickerTaxonomyMutation.mutateAsync({ ticker, payload })
    } finally {
      setPendingTicker(null)
    }
  }

  async function handleCreateTheme(name: string): Promise<void> {
    setPendingThemeAction('create')
    setPendingThemeId(null)
    try {
      await createThemeMutation.mutateAsync({ name })
    } finally {
      setPendingThemeAction(null)
    }
  }

  async function handleRenameTheme(themeId: number, name: string): Promise<void> {
    setPendingThemeAction('rename')
    setPendingThemeId(themeId)
    try {
      await renameThemeMutation.mutateAsync({ themeId, name })
    } finally {
      setPendingThemeAction(null)
      setPendingThemeId(null)
    }
  }

  async function handleDeleteTheme(themeId: number): Promise<void> {
    setPendingThemeAction('delete')
    setPendingThemeId(themeId)
    try {
      await deleteThemeMutation.mutateAsync({ themeId })
    } finally {
      setPendingThemeAction(null)
      setPendingThemeId(null)
    }
  }

  function resetThemeMutations(): void {
    createThemeMutation.reset()
    renameThemeMutation.reset()
    deleteThemeMutation.reset()
  }

  return {
    createThemeMutation,
    deleteThemeMutation,
    handleCancelPreview,
    handleConfirmImport,
    handleCreateTheme,
    handleDeleteTheme,
    handlePreview,
    handleRenameTheme,
    handleSaveTickerTaxonomy,
    importMutation,
    lastWarnings,
    pendingPreview,
    pendingThemeAction,
    pendingThemeId,
    pendingTicker,
    previewMutation,
    renameThemeMutation,
    resetThemeMutations,
    tickerTaxonomyQuery,
    updateTickerTaxonomyMutation,
  }
}
