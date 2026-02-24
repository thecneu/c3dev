import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  type BackendImportedHoldingRow,
  type ImportOwnerPayload,
  type ImportPreviewResponse,
  type UpdateTickerTaxonomyPayload,
} from '@/adapters/backend-api'
import {
  useCreateThemeMutation,
  useDeleteThemeMutation,
  useImportOwnerRowsMutation,
  usePreviewOwnerImportMutation,
  useRenameThemeMutation,
  useTickerTaxonomyQuery,
  useUpdateTickerTaxonomyMutation,
} from '@/adapters/portfolio-hooks'
import { ImportPreview } from '@/components/import-preview/import-preview'
import { OwnerImportForm } from '@/components/owner-import-form/owner-import-form'
import { QueryError } from '@/components/query-error/query-error'
import { ThemeManager } from '@/components/theme-manager/theme-manager'
import { TickerTaxonomyTable } from '@/components/ticker-taxonomy-table/ticker-taxonomy-table'
import { Button } from '@/components/ui/button'
import { importHoldingsCsv } from '@/lib/csv'
import { type OwnerId } from '@/lib/model'

interface PendingPreviewState {
  payload: ImportOwnerPayload
  preview: ImportPreviewResponse
  rowWarnings: string[]
}

export function TaggingPage() {
  const [lastWarnings, setLastWarnings] = useState<string[]>([])
  const [pendingPreview, setPendingPreview] = useState<PendingPreviewState | null>(null)
  const [pendingTicker, setPendingTicker] = useState<string | null>(null)
  const [pendingThemeId, setPendingThemeId] = useState<number | null>(null)
  const [pendingThemeAction, setPendingThemeAction] = useState<'create' | 'rename' | 'delete' | null>(null)

  const previewMutation = usePreviewOwnerImportMutation()
  const importMutation = useImportOwnerRowsMutation()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()
  const updateTickerTaxonomyMutation = useUpdateTickerTaxonomyMutation()
  const createThemeMutation = useCreateThemeMutation()
  const renameThemeMutation = useRenameThemeMutation()
  const deleteThemeMutation = useDeleteThemeMutation()

  const handlePreview = useCallback(
    async (owner: OwnerId, file: File): Promise<void> => {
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
    },
    [previewMutation],
  )

  const handleConfirmImport = useCallback(async (): Promise<void> => {
    if (!pendingPreview) {
      return
    }

    await importMutation.mutateAsync(pendingPreview.payload)
    setLastWarnings(pendingPreview.rowWarnings)
    setPendingPreview(null)
  }, [importMutation, pendingPreview])

  const handleCancelPreview = useCallback(() => {
    setPendingPreview(null)
  }, [])

  const handlePreviewErrorRetry = useCallback(() => {
    previewMutation.reset()
  }, [previewMutation])

  const handleImportErrorRetry = useCallback(() => {
    importMutation.reset()
  }, [importMutation])

  const handleSaveTickerTaxonomy = useCallback(
    async (ticker: string, payload: UpdateTickerTaxonomyPayload): Promise<void> => {
      setPendingTicker(ticker)
      try {
        await updateTickerTaxonomyMutation.mutateAsync({ ticker, payload })
      } finally {
        setPendingTicker(null)
      }
    },
    [updateTickerTaxonomyMutation],
  )

  const handleCreateTheme = useCallback(
    async (name: string): Promise<void> => {
      setPendingThemeAction('create')
      setPendingThemeId(null)
      try {
        await createThemeMutation.mutateAsync({ name })
      } finally {
        setPendingThemeAction(null)
      }
    },
    [createThemeMutation],
  )

  const handleRenameTheme = useCallback(
    async (themeId: number, name: string): Promise<void> => {
      setPendingThemeAction('rename')
      setPendingThemeId(themeId)
      try {
        await renameThemeMutation.mutateAsync({ themeId, name })
      } finally {
        setPendingThemeAction(null)
        setPendingThemeId(null)
      }
    },
    [renameThemeMutation],
  )

  const handleDeleteTheme = useCallback(
    async (themeId: number): Promise<void> => {
      setPendingThemeAction('delete')
      setPendingThemeId(themeId)
      try {
        await deleteThemeMutation.mutateAsync({ themeId })
      } finally {
        setPendingThemeAction(null)
        setPendingThemeId(null)
      }
    },
    [deleteThemeMutation],
  )

  const handleTickerTaxonomyLoadRetry = useCallback(() => {
    void tickerTaxonomyQuery.refetch()
  }, [tickerTaxonomyQuery])

  const handleTickerTaxonomyMutationRetry = useCallback(() => {
    updateTickerTaxonomyMutation.reset()
  }, [updateTickerTaxonomyMutation])

  const handleThemeMutationRetry = useCallback(() => {
    createThemeMutation.reset()
    renameThemeMutation.reset()
    deleteThemeMutation.reset()
  }, [createThemeMutation, deleteThemeMutation, renameThemeMutation])

  return (
    <main className='mx-auto max-w-5xl space-y-5 px-4 py-5'>
      <header className='space-y-1'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-xl font-semibold'>Tagging Workspace</h1>
          <Button asChild size='sm' variant='outline'>
            <Link to='/'>Back to Portfolio</Link>
          </Button>
        </div>
        <p className='text-sm text-muted-foreground'>
          CSV import, ticker taxonomy labeling, and growth-theme management.
        </p>
      </header>

      <OwnerImportForm
        hasPreview={pendingPreview !== null}
        isConfirming={importMutation.isPending}
        isPreviewing={previewMutation.isPending}
        onCancelPreview={handleCancelPreview}
        onConfirmImport={handleConfirmImport}
        onPreview={handlePreview}
        previewOwner={pendingPreview?.payload.owner ?? null}
      />

      {previewMutation.error ? (
        <QueryError
          title='Preview failed'
          message={previewMutation.error.message}
          onRetry={handlePreviewErrorRetry}
        />
      ) : null}

      {importMutation.error ? (
        <QueryError
          title='Import failed'
          message={importMutation.error.message}
          onRetry={handleImportErrorRetry}
        />
      ) : null}

      {tickerTaxonomyQuery.error ? (
        <QueryError
          title='Failed to load ticker taxonomy'
          message={tickerTaxonomyQuery.error.message}
          onRetry={handleTickerTaxonomyLoadRetry}
        />
      ) : null}

      {updateTickerTaxonomyMutation.error ? (
        <QueryError
          title='Failed to save ticker taxonomy'
          message={updateTickerTaxonomyMutation.error.message}
          onRetry={handleTickerTaxonomyMutationRetry}
        />
      ) : null}

      {createThemeMutation.error || renameThemeMutation.error || deleteThemeMutation.error ? (
        <QueryError
          title='Theme update failed'
          message={
            createThemeMutation.error?.message ??
            renameThemeMutation.error?.message ??
            deleteThemeMutation.error?.message ??
            'Theme update failed.'
          }
          onRetry={handleThemeMutationRetry}
        />
      ) : null}

      {pendingPreview ? <ImportPreview preview={pendingPreview.preview} warnings={pendingPreview.rowWarnings} /> : null}

      {pendingPreview === null && lastWarnings.length > 0 ? (
        <section className='space-y-1 rounded-md border border-border p-3'>
          <h2 className='text-sm font-semibold'>Import warnings</h2>
          {lastWarnings.slice(0, 10).map((warning) => (
            <p key={warning} className='text-sm text-muted-foreground'>
              {warning}
            </p>
          ))}
        </section>
      ) : null}

      {tickerTaxonomyQuery.isLoading ? (
        <section className='rounded-md border border-border p-3'>
          <div className='h-4 w-32 animate-pulse rounded bg-muted' />
          <div className='mt-2 h-3 w-full animate-pulse rounded bg-muted/70' />
          <div className='mt-2 h-3 w-4/5 animate-pulse rounded bg-muted/70' />
        </section>
      ) : null}

      {tickerTaxonomyQuery.data ? (
        <>
          <TickerTaxonomyTable
            onSave={handleSaveTickerTaxonomy}
            pendingTicker={pendingTicker}
            rows={tickerTaxonomyQuery.data.tickers}
            themes={tickerTaxonomyQuery.data.themes}
          />
          <ThemeManager
            onCreate={handleCreateTheme}
            onDelete={handleDeleteTheme}
            onRename={handleRenameTheme}
            pendingAction={pendingThemeAction}
            pendingThemeId={pendingThemeId}
            themes={tickerTaxonomyQuery.data.themes}
          />
        </>
      ) : null}
    </main>
  )
}
