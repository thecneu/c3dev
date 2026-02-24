import { useCallback } from 'react'
import { Link } from 'react-router-dom'

import { ImportPreview } from '@/components/import-preview/import-preview'
import { OwnerImportForm } from '@/components/owner-import-form/owner-import-form'
import { QueryError } from '@/components/query-error/query-error'
import { ThemeManager } from '@/components/theme-manager/theme-manager'
import { TickerTaxonomyTable } from '@/components/ticker-taxonomy-table/ticker-taxonomy-table'
import { Button } from '@/components/ui/button'
import { useTaggingWorkspace } from '@/hooks/use-tagging-workspace'

export function TaggingPage() {
  const {
    createThemeMutation,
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
    deleteThemeMutation,
  } = useTaggingWorkspace()

  const themeMutationError =
    createThemeMutation.error ?? renameThemeMutation.error ?? deleteThemeMutation.error ?? null
  const handleTickerTaxonomyRetry = useCallback(() => {
    void tickerTaxonomyQuery.refetch()
  }, [tickerTaxonomyQuery])
  const handleTickerTaxonomyMutationRetry = useCallback(() => {
    updateTickerTaxonomyMutation.reset()
  }, [updateTickerTaxonomyMutation])
  const handlePreviewRetry = useCallback(() => {
    previewMutation.reset()
  }, [previewMutation])
  const handleImportRetry = useCallback(() => {
    importMutation.reset()
  }, [importMutation])

  return (
    <main className="mx-auto w-full max-w-[100rem] space-y-5 px-6 py-5">
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Tagging</h1>
          <Button asChild size="sm" variant="outline">
            <Link to="/">Back to Portfolio</Link>
          </Button>
        </div>
        <p className="text-muted-foreground text-sm">
          CSV import, ticker taxonomy labeling, and growth-theme management.
        </p>
      </header>

      {tickerTaxonomyQuery.error ? (
        <QueryError
          title="Failed to load ticker taxonomy"
          message={tickerTaxonomyQuery.error.message}
          onRetry={handleTickerTaxonomyRetry}
        />
      ) : null}

      {updateTickerTaxonomyMutation.error ? (
        <QueryError
          title="Failed to save ticker taxonomy"
          message={updateTickerTaxonomyMutation.error.message}
          onRetry={handleTickerTaxonomyMutationRetry}
        />
      ) : null}

      {themeMutationError ? (
        <QueryError
          title="Theme update failed"
          message={themeMutationError.message}
          onRetry={resetThemeMutations}
        />
      ) : null}

      {tickerTaxonomyQuery.isLoading ? <TickerTaxonomySkeleton /> : null}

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
          title="Preview failed"
          message={previewMutation.error.message}
          onRetry={handlePreviewRetry}
        />
      ) : null}

      {importMutation.error ? (
        <QueryError
          title="Import failed"
          message={importMutation.error.message}
          onRetry={handleImportRetry}
        />
      ) : null}

      {pendingPreview ? (
        <ImportPreview preview={pendingPreview.preview} warnings={pendingPreview.rowWarnings} />
      ) : null}

      {pendingPreview === null && lastWarnings.length > 0 ? (
        <ImportWarnings warnings={lastWarnings} />
      ) : null}
    </main>
  )
}

function TickerTaxonomySkeleton() {
  return (
    <section className="border-border rounded-md border p-3">
      <div className="bg-muted h-4 w-32 animate-pulse rounded" />
      <div className="bg-muted/70 mt-2 h-3 w-full animate-pulse rounded" />
      <div className="bg-muted/70 mt-2 h-3 w-4/5 animate-pulse rounded" />
    </section>
  )
}

type ImportWarningsProps = {
  warnings: string[]
}

function ImportWarnings({ warnings }: ImportWarningsProps) {
  return (
    <section className="border-border space-y-1 rounded-md border p-3">
      <h2 className="text-sm font-semibold">Import warnings</h2>
      {warnings.slice(0, 10).map((warning) => (
        <p key={warning} className="text-muted-foreground text-sm">
          {warning}
        </p>
      ))}
    </section>
  )
}
