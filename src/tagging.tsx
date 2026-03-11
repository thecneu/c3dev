import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import { ImportPreview } from '@/components/import/import-preview'
import { TaggingWorkspacePanels } from '@/components/tagging/tagging-workspace-panels'
import { PortfolioTargetsEditor } from '@/components/tagging/portfolio-targets-editor'
import { TickerTargetsEditor } from '@/components/tagging/ticker-targets-editor'
import { OwnerImportForm } from '@/components/import/owner-import-form'
import { QueryError } from '@/components/query-error'
import { Button } from '@/components/ui/button'
import { usePortfolioTargetsWorkspace } from '@/hooks/use-portfolio-targets-workspace'
import { useTaggingWorkspace } from '@/hooks/use-tagging-workspace'
import { type AccountType } from '@/lib/model'

type TaggingTabId = 'targets' | 'workspace'

export function TaggingPage() {
  const [activeTab, setActiveTab] = useState<TaggingTabId>('targets')

  const {
    createThemeGroupMutation,
    createThemeMutation,
    deleteThemeMutation,
    handleCancelPreview,
    handleConfirmImport,
    handleCreateThemeGroup,
    handleCreateTheme,
    handleDeleteTheme,
    handlePreview,
    handleRenameTheme,
    handleSaveTickerTaxonomy,
    handleSaveWatchlistItem,
    importMutation,
    lastWarnings,
    pendingPreview,
    pendingGroupThemeId,
    pendingThemeAction,
    pendingThemeId,
    pendingTicker,
    pendingWatchlistItemId,
    previewMutation,
    renameThemeMutation,
    resetThemeMutations,
    resetWatchlistItemMutation,
    tickerTaxonomyQuery,
    updateTickerTaxonomyMutation,
    updateWatchlistItemMutation,
    watchlistQuery,
  } = useTaggingWorkspace()

  const {
    accountSections,
    isLoadingSnapshot,
    portfolioTargetsQuery,
    retrySnapshot,
    saveTargetForAccount,
    saveTickerTarget,
    saveTickerTargetGroup,
    savingAccountType,
    selectedOwner,
    setSelectedOwner,
    snapshotError,
    tickerTargetSections,
    tickerTargetsQuery,
    upsertTickerTargetMutation,
    upsertTickerTargetsBatchMutation,
    upsertPortfolioTargetMutation,
  } = usePortfolioTargetsWorkspace()

  const themeMutationError =
    createThemeMutation.error ??
    createThemeGroupMutation.error ??
    renameThemeMutation.error ??
    deleteThemeMutation.error ??
    null
  const watchlistMutationError = updateWatchlistItemMutation.error ?? null

  const handleShowTargetsTab = useCallback(() => {
    setActiveTab('targets')
  }, [])

  const handleShowWorkspaceTab = useCallback(() => {
    setActiveTab('workspace')
  }, [])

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

  const handleWatchlistRetry = useCallback(() => {
    void watchlistQuery.refetch()
  }, [watchlistQuery])
  const handleWatchlistMutationRetry = useCallback(() => {
    resetWatchlistItemMutation()
  }, [resetWatchlistItemMutation])

  const handlePortfolioTargetsRetry = useCallback(() => {
    void portfolioTargetsQuery.refetch()
  }, [portfolioTargetsQuery])

  const handleTargetSaveRetry = useCallback(() => {
    upsertPortfolioTargetMutation.reset()
  }, [upsertPortfolioTargetMutation])

  const handleTickerTargetsRetry = useCallback(() => {
    void tickerTargetsQuery.refetch()
  }, [tickerTargetsQuery])

  const handleTickerTargetSaveRetry = useCallback(() => {
    upsertTickerTargetMutation.reset()
    upsertTickerTargetsBatchMutation.reset()
  }, [upsertTickerTargetMutation, upsertTickerTargetsBatchMutation])

  const handleTargetSnapshotRetry = useCallback(() => {
    void retrySnapshot()
  }, [retrySnapshot])

  const handleSaveTickerTargetRow = useCallback(
    async (
      accountType: AccountType,
      ticker: string,
      targetPctOfAccount: number,
    ): Promise<void> => {
      await saveTickerTarget(accountType, ticker, { targetPctOfAccount })
    },
    [saveTickerTarget],
  )

  const isTargetsTab = activeTab === 'targets'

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
          Targets, ticker taxonomy labeling, growth-theme management, and CSV import.
        </p>
      </header>

      <section className="border-border bg-muted/20 flex items-center gap-2 rounded-md border p-2">
        <Button
          onClick={handleShowTargetsTab}
          size="sm"
          type="button"
          variant={isTargetsTab ? 'default' : 'outline'}
        >
          Targets
        </Button>
        <Button
          onClick={handleShowWorkspaceTab}
          size="sm"
          type="button"
          variant={isTargetsTab ? 'outline' : 'default'}
        >
          Tagging + Import
        </Button>
      </section>

      {isTargetsTab ? (
        <>
          {snapshotError ? (
            <QueryError
              title="Failed to load target snapshot"
              message={snapshotError.message}
              onRetry={handleTargetSnapshotRetry}
            />
          ) : null}

          {portfolioTargetsQuery.error ? (
            <QueryError
              title="Failed to load targets"
              message={portfolioTargetsQuery.error.message}
              onRetry={handlePortfolioTargetsRetry}
            />
          ) : null}

          {upsertPortfolioTargetMutation.error ? (
            <QueryError
              title="Failed to save targets"
              message={upsertPortfolioTargetMutation.error.message}
              onRetry={handleTargetSaveRetry}
            />
          ) : null}

          {tickerTargetsQuery.error ? (
            <QueryError
              title="Failed to load ticker targets"
              message={tickerTargetsQuery.error.message}
              onRetry={handleTickerTargetsRetry}
            />
          ) : null}

          {upsertTickerTargetMutation.error || upsertTickerTargetsBatchMutation.error ? (
            <QueryError
              title="Failed to save ticker targets"
              message={
                upsertTickerTargetMutation.error?.message ??
                upsertTickerTargetsBatchMutation.error?.message ??
                'Ticker target update failed.'
              }
              onRetry={handleTickerTargetSaveRetry}
            />
          ) : null}

          {!isLoadingSnapshot && !snapshotError && !portfolioTargetsQuery.isLoading && !portfolioTargetsQuery.error ? (
            <PortfolioTargetsEditor
              accountSections={accountSections}
              onOwnerChange={setSelectedOwner}
              onSaveForAccount={saveTargetForAccount}
              saveError={null}
              selectedOwner={selectedOwner}
              savingAccountType={savingAccountType}
            />
          ) : null}

          {!isLoadingSnapshot &&
          !snapshotError &&
          !tickerTargetsQuery.isLoading &&
          !tickerTargetsQuery.error ? (
            <TickerTargetsEditor
              accountSections={tickerTargetSections}
              batchSaveError={upsertTickerTargetsBatchMutation.error?.message ?? null}
              onSaveGroup={saveTickerTargetGroup}
              onSaveRow={handleSaveTickerTargetRow}
              saveError={upsertTickerTargetMutation.error?.message ?? null}
              selectedOwner={selectedOwner}
            />
          ) : null}

          {isLoadingSnapshot || portfolioTargetsQuery.isLoading || tickerTargetsQuery.isLoading ? (
            <TargetsEditorSkeleton />
          ) : null}
        </>
      ) : (
        <>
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

          {watchlistQuery.error ? (
            <QueryError
              title="Failed to load watchlist"
              message={watchlistQuery.error.message}
              onRetry={handleWatchlistRetry}
            />
          ) : null}

          {watchlistMutationError ? (
            <QueryError
              title="Watchlist update failed"
              message={watchlistMutationError.message}
              onRetry={handleWatchlistMutationRetry}
            />
          ) : null}

          {tickerTaxonomyQuery.isLoading ? <TickerTaxonomySkeleton /> : null}

          {tickerTaxonomyQuery.data && watchlistQuery.data ? (
            <TaggingWorkspacePanels
              groups={tickerTaxonomyQuery.data.groups}
              onCreateGroup={handleCreateThemeGroup}
              onCreateTheme={handleCreateTheme}
              onDeleteTheme={handleDeleteTheme}
              onRenameTheme={handleRenameTheme}
              onSaveTickerTaxonomy={handleSaveTickerTaxonomy}
              onSaveWatchlistItem={handleSaveWatchlistItem}
              pendingGroupThemeId={pendingGroupThemeId}
              pendingThemeAction={pendingThemeAction}
              pendingThemeId={pendingThemeId}
              pendingTicker={pendingTicker}
              pendingWatchlistItemId={pendingWatchlistItemId}
              themes={tickerTaxonomyQuery.data.themes}
              tickerRows={tickerTaxonomyQuery.data.tickers}
              watchlistItems={watchlistQuery.data.items}
            />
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
        </>
      )}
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

function TargetsEditorSkeleton() {
  return (
    <section className="border-border space-y-2 rounded-md border p-3">
      <div className="bg-muted h-5 w-24 animate-pulse rounded" />
      <div className="grid gap-2 md:grid-cols-2">
        <div className="bg-muted/70 h-9 w-full animate-pulse rounded" />
        <div className="bg-muted/70 h-9 w-full animate-pulse rounded" />
      </div>
      <div className="bg-muted/70 h-20 w-full animate-pulse rounded" />
      <div className="bg-muted/70 h-9 w-full animate-pulse rounded" />
    </section>
  )
}
