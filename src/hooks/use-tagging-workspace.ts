import { useState } from 'react'

import {
  type BackendImportedHoldingRow,
  type ImportOwnerPayload,
  type ImportPreviewResponse,
  type UpdateTickerTaxonomyPayload,
  type UpdateWatchlistItemPayload,
} from '@/api/types'
import {
  useCreateThemeGroupMutation,
  useCreateThemeMutation,
  useDeleteThemeGroupMutation,
  useDeleteThemeMutation,
  useImportOwnerRowsMutation,
  usePreviewOwnerImportMutation,
  useRenameThemeGroupMutation,
  useRenameThemeMutation,
  useTickerTaxonomyQuery,
  useUpdateTickerTaxonomyMutation,
} from '@/hooks/portfolio'
import {
  useUpdateWatchlistItemMutation,
  useWatchlistItemsQuery,
} from '@/hooks/use-watchlist'
import { importHoldingsCsv } from '@/lib/csv'
import { type OwnerId } from '@/lib/model'

type PendingPreviewState = {
  payload: ImportOwnerPayload
  preview: ImportPreviewResponse
  rowWarnings: string[]
}

type ThemeAction = 'create' | 'rename' | 'delete'
type ThemeGroupAction = 'rename' | 'delete'

export function useTaggingWorkspace() {
  const [lastWarnings, setLastWarnings] = useState<string[]>([])
  const [pendingPreview, setPendingPreview] = useState<PendingPreviewState | null>(null)
  const [pendingTicker, setPendingTicker] = useState<string | null>(null)
  const [pendingThemeId, setPendingThemeId] = useState<number | null>(null)
  const [pendingThemeAction, setPendingThemeAction] = useState<ThemeAction | null>(null)
  const [pendingGroupThemeId, setPendingGroupThemeId] = useState<number | null>(null)
  const [pendingGroupId, setPendingGroupId] = useState<number | null>(null)
  const [pendingGroupAction, setPendingGroupAction] = useState<ThemeGroupAction | null>(null)
  const [pendingWatchlistItemId, setPendingWatchlistItemId] = useState<number | null>(null)

  const previewMutation = usePreviewOwnerImportMutation()
  const importMutation = useImportOwnerRowsMutation()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()
  const watchlistQuery = useWatchlistItemsQuery()
  const updateTickerTaxonomyMutation = useUpdateTickerTaxonomyMutation()
  const updateWatchlistItemMutation = useUpdateWatchlistItemMutation()
  const createThemeGroupMutation = useCreateThemeGroupMutation()
  const createThemeMutation = useCreateThemeMutation()
  const renameThemeGroupMutation = useRenameThemeGroupMutation()
  const renameThemeMutation = useRenameThemeMutation()
  const deleteThemeGroupMutation = useDeleteThemeGroupMutation()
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

  async function handleSaveWatchlistItem(
    itemId: number,
    payload: UpdateWatchlistItemPayload,
  ): Promise<void> {
    setPendingWatchlistItemId(itemId)
    try {
      await updateWatchlistItemMutation.mutateAsync({ itemId, payload })
    } finally {
      setPendingWatchlistItemId(null)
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

  async function handleCreateThemeGroup(themeId: number, name: string): Promise<void> {
    setPendingGroupThemeId(themeId)
    try {
      await createThemeGroupMutation.mutateAsync({ themeId, name })
    } finally {
      setPendingGroupThemeId(null)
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

  async function handleRenameThemeGroup(groupId: number, name: string): Promise<void> {
    setPendingGroupAction('rename')
    setPendingGroupId(groupId)
    try {
      await renameThemeGroupMutation.mutateAsync({ groupId, name })
    } finally {
      setPendingGroupAction(null)
      setPendingGroupId(null)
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

  async function handleDeleteThemeGroup(groupId: number): Promise<void> {
    setPendingGroupAction('delete')
    setPendingGroupId(groupId)
    try {
      await deleteThemeGroupMutation.mutateAsync({ groupId })
    } finally {
      setPendingGroupAction(null)
      setPendingGroupId(null)
    }
  }

  function resetThemeMutations(): void {
    createThemeGroupMutation.reset()
    createThemeMutation.reset()
    renameThemeGroupMutation.reset()
    renameThemeMutation.reset()
    deleteThemeGroupMutation.reset()
    deleteThemeMutation.reset()
  }

  function resetWatchlistItemMutation(): void {
    updateWatchlistItemMutation.reset()
  }

  return {
    createThemeGroupMutation,
    createThemeMutation,
    deleteThemeGroupMutation,
    deleteThemeMutation,
    handleCancelPreview,
    handleConfirmImport,
    handleCreateThemeGroup,
    handleCreateTheme,
    handleDeleteThemeGroup,
    handleDeleteTheme,
    handlePreview,
    handleRenameThemeGroup,
    handleRenameTheme,
    handleSaveTickerTaxonomy,
    handleSaveWatchlistItem,
    importMutation,
    lastWarnings,
    pendingPreview,
    pendingGroupAction,
    pendingGroupId,
    pendingGroupThemeId,
    pendingThemeAction,
    pendingThemeId,
    pendingTicker,
    pendingWatchlistItemId,
    previewMutation,
    renameThemeGroupMutation,
    renameThemeMutation,
    resetThemeMutations,
    resetWatchlistItemMutation,
    tickerTaxonomyQuery,
    updateTickerTaxonomyMutation,
    updateWatchlistItemMutation,
    watchlistQuery,
  }
}
