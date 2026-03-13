import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import { TaggingTargetsTabContent } from '@/components/tagging/tagging-targets-tab-content'
import { TaggingWorkspaceTabContent } from '@/components/tagging/tagging-workspace-tab-content'
import { Button } from '@/components/ui/button'
import { usePortfolioTargetsWorkspace } from '@/hooks/use-portfolio-targets-workspace'
import { useTaggingWorkspace } from '@/hooks/use-tagging-workspace'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'
import { type WatchlistItem } from '@/api/types'
import { type AccountType } from '@/lib/model'

type TaggingTabId = 'targets' | 'workspace'
const EMPTY_GROUPS: ThemeGroupOption[] = []
const EMPTY_THEMES: ThemeOption[] = []
const EMPTY_TICKER_ROWS: TickerTaxonomyItem[] = []
const EMPTY_WATCHLIST_ITEMS: WatchlistItem[] = []

export function TaggingPage() {
  const [activeTab, setActiveTab] = useState<TaggingTabId>('targets')

  const {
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
    renameThemeGroupMutation.error ??
    renameThemeMutation.error ??
    deleteThemeGroupMutation.error ??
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
        <TaggingTargetsTabContent
          accountSections={accountSections}
          isLoadingSnapshot={
            isLoadingSnapshot || portfolioTargetsQuery.isLoading || tickerTargetsQuery.isLoading
          }
          onOwnerChange={setSelectedOwner}
          onRetryPortfolioTargets={handlePortfolioTargetsRetry}
          onRetrySnapshot={handleTargetSnapshotRetry}
          onRetryTargetSave={handleTargetSaveRetry}
          onRetryTickerTargetLoad={handleTickerTargetsRetry}
          onRetryTickerTargetSave={handleTickerTargetSaveRetry}
          onSaveForAccount={saveTargetForAccount}
          onSaveGroup={saveTickerTargetGroup}
          onSaveRow={handleSaveTickerTargetRow}
          portfolioTargetsErrorMessage={portfolioTargetsQuery.error?.message ?? null}
          saveTargetsErrorMessage={upsertPortfolioTargetMutation.error?.message ?? null}
          savingAccountType={savingAccountType}
          selectedOwner={selectedOwner}
          snapshotErrorMessage={snapshotError?.message ?? null}
          tickerTargetSections={tickerTargetSections}
          tickerTargetsErrorMessage={tickerTargetsQuery.error?.message ?? null}
          tickerTargetsSaveErrorMessage={
            upsertTickerTargetMutation.error?.message ??
            upsertTickerTargetsBatchMutation.error?.message ??
            null
          }
        />
      ) : (
        <TaggingWorkspaceTabContent
          groups={tickerTaxonomyQuery.data?.groups ?? EMPTY_GROUPS}
          hasWorkspaceData={tickerTaxonomyQuery.data !== undefined && watchlistQuery.data !== undefined}
          importErrorMessage={importMutation.error?.message ?? null}
          isConfirmingImport={importMutation.isPending}
          isLoadingTickerTaxonomy={tickerTaxonomyQuery.isLoading}
          isPreviewingImport={previewMutation.isPending}
          lastWarnings={lastWarnings}
          onCancelPreview={handleCancelPreview}
          onConfirmImport={handleConfirmImport}
          onCreateGroup={handleCreateThemeGroup}
          onCreateTheme={handleCreateTheme}
          onDeleteGroup={handleDeleteThemeGroup}
          onDeleteTheme={handleDeleteTheme}
          onPreview={handlePreview}
          onRenameGroup={handleRenameThemeGroup}
          onRenameTheme={handleRenameTheme}
          onRetryImport={handleImportRetry}
          onRetryPreview={handlePreviewRetry}
          onRetryTickerTaxonomy={handleTickerTaxonomyRetry}
          onRetryTickerTaxonomySave={handleTickerTaxonomyMutationRetry}
          onRetryWatchlist={handleWatchlistRetry}
          onRetryWatchlistSave={handleWatchlistMutationRetry}
          onSaveTickerTaxonomy={handleSaveTickerTaxonomy}
          onSaveWatchlistItem={handleSaveWatchlistItem}
          pendingGroupAction={pendingGroupAction}
          pendingGroupId={pendingGroupId}
          pendingGroupThemeId={pendingGroupThemeId}
          pendingPreview={pendingPreview}
          pendingThemeAction={pendingThemeAction}
          pendingThemeId={pendingThemeId}
          pendingTicker={pendingTicker}
          pendingWatchlistItemId={pendingWatchlistItemId}
          previewErrorMessage={previewMutation.error?.message ?? null}
          resetThemeMutations={resetThemeMutations}
          themes={tickerTaxonomyQuery.data?.themes ?? EMPTY_THEMES}
          themeErrorMessage={themeMutationError?.message ?? null}
          tickerRows={tickerTaxonomyQuery.data?.tickers ?? EMPTY_TICKER_ROWS}
          tickerTaxonomyErrorMessage={tickerTaxonomyQuery.error?.message ?? null}
          tickerTaxonomySaveErrorMessage={updateTickerTaxonomyMutation.error?.message ?? null}
          watchlistErrorMessage={watchlistQuery.error?.message ?? null}
          watchlistItems={watchlistQuery.data?.items ?? EMPTY_WATCHLIST_ITEMS}
          watchlistMutationErrorMessage={watchlistMutationError?.message ?? null}
        />
      )}
    </main>
  )
}
