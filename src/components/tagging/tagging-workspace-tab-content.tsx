import { ImportPreview } from '@/components/import/import-preview'
import { OwnerImportForm } from '@/components/import/owner-import-form'
import { QueryError } from '@/components/query-error'
import { TaggingWorkspacePanels } from '@/components/tagging/tagging-workspace-panels'
import { type OwnerId } from '@/lib/model'

type TaggingWorkspaceTabContentProps = {
  groups: Array<{ id: number; themeId: number; name: string }>
  hasWorkspaceData: boolean
  importErrorMessage: string | null
  isConfirmingImport: boolean
  isLoadingTickerTaxonomy: boolean
  isPreviewingImport: boolean
  lastWarnings: string[]
  onCancelPreview: () => void
  onConfirmImport: () => Promise<void>
  onCreateGroup: (themeId: number, name: string) => Promise<void>
  onCreateTheme: (name: string) => Promise<void>
  onDeleteGroup: (groupId: number) => Promise<void>
  onDeleteTheme: (themeId: number) => Promise<void>
  onPreview: (owner: OwnerId, file: File) => Promise<void>
  onRenameGroup: (groupId: number, name: string) => Promise<void>
  onRenameTheme: (themeId: number, name: string) => Promise<void>
  onRetryImport: () => void
  onRetryPreview: () => void
  onRetryTickerTaxonomy: () => void
  onRetryTickerTaxonomySave: () => void
  onRetryWatchlist: () => void
  onRetryWatchlistSave: () => void
  onSaveTickerTaxonomy: Parameters<typeof TaggingWorkspacePanels>[0]['onSaveTickerTaxonomy']
  onSaveWatchlistItem: Parameters<typeof TaggingWorkspacePanels>[0]['onSaveWatchlistItem']
  pendingGroupAction: 'rename' | 'delete' | null
  pendingGroupId: number | null
  pendingGroupThemeId: number | null
  pendingPreview:
    | {
        payload: { owner: OwnerId }
        preview: Parameters<typeof ImportPreview>[0]['preview']
        rowWarnings: string[]
      }
    | null
  pendingThemeAction: 'create' | 'rename' | 'delete' | null
  pendingThemeId: number | null
  pendingTicker: string | null
  pendingWatchlistItemId: number | null
  previewErrorMessage: string | null
  resetThemeMutations: () => void
  themes: Parameters<typeof TaggingWorkspacePanels>[0]['themes']
  themeErrorMessage: string | null
  tickerRows: Parameters<typeof TaggingWorkspacePanels>[0]['tickerRows']
  tickerTaxonomyErrorMessage: string | null
  tickerTaxonomySaveErrorMessage: string | null
  watchlistErrorMessage: string | null
  watchlistItems: Parameters<typeof TaggingWorkspacePanels>[0]['watchlistItems']
  watchlistMutationErrorMessage: string | null
}

export function TaggingWorkspaceTabContent({
  groups,
  hasWorkspaceData,
  importErrorMessage,
  isConfirmingImport,
  isLoadingTickerTaxonomy,
  isPreviewingImport,
  lastWarnings,
  onCancelPreview,
  onConfirmImport,
  onCreateGroup,
  onCreateTheme,
  onDeleteGroup,
  onDeleteTheme,
  onPreview,
  onRenameGroup,
  onRenameTheme,
  onRetryImport,
  onRetryPreview,
  onRetryTickerTaxonomy,
  onRetryTickerTaxonomySave,
  onRetryWatchlist,
  onRetryWatchlistSave,
  onSaveTickerTaxonomy,
  onSaveWatchlistItem,
  pendingGroupAction,
  pendingGroupId,
  pendingGroupThemeId,
  pendingPreview,
  pendingThemeAction,
  pendingThemeId,
  pendingTicker,
  pendingWatchlistItemId,
  previewErrorMessage,
  resetThemeMutations,
  themes,
  themeErrorMessage,
  tickerRows,
  tickerTaxonomyErrorMessage,
  tickerTaxonomySaveErrorMessage,
  watchlistErrorMessage,
  watchlistItems,
  watchlistMutationErrorMessage,
}: TaggingWorkspaceTabContentProps) {
  return (
    <>
      {tickerTaxonomyErrorMessage ? (
        <QueryError
          title="Failed to load ticker taxonomy"
          message={tickerTaxonomyErrorMessage}
          onRetry={onRetryTickerTaxonomy}
        />
      ) : null}

      {tickerTaxonomySaveErrorMessage ? (
        <QueryError
          title="Failed to save ticker taxonomy"
          message={tickerTaxonomySaveErrorMessage}
          onRetry={onRetryTickerTaxonomySave}
        />
      ) : null}

      {themeErrorMessage ? (
        <QueryError title="Theme update failed" message={themeErrorMessage} onRetry={resetThemeMutations} />
      ) : null}

      {watchlistErrorMessage ? (
        <QueryError title="Failed to load watchlist" message={watchlistErrorMessage} onRetry={onRetryWatchlist} />
      ) : null}

      {watchlistMutationErrorMessage ? (
        <QueryError
          title="Watchlist update failed"
          message={watchlistMutationErrorMessage}
          onRetry={onRetryWatchlistSave}
        />
      ) : null}

      {previewErrorMessage ? (
        <QueryError title="Preview failed" message={previewErrorMessage} onRetry={onRetryPreview} />
      ) : null}

      {importErrorMessage ? (
        <QueryError title="Import failed" message={importErrorMessage} onRetry={onRetryImport} />
      ) : null}

      {isLoadingTickerTaxonomy ? <TickerTaxonomySkeleton /> : null}

      {hasWorkspaceData ? (
        <TaggingWorkspacePanels
          groups={groups}
          onCreateGroup={onCreateGroup}
          onCreateTheme={onCreateTheme}
          onDeleteGroup={onDeleteGroup}
          onDeleteTheme={onDeleteTheme}
          onRenameGroup={onRenameGroup}
          onRenameTheme={onRenameTheme}
          pendingGroupAction={pendingGroupAction}
          pendingGroupId={pendingGroupId}
          onSaveTickerTaxonomy={onSaveTickerTaxonomy}
          onSaveWatchlistItem={onSaveWatchlistItem}
          pendingGroupThemeId={pendingGroupThemeId}
          pendingThemeAction={pendingThemeAction}
          pendingThemeId={pendingThemeId}
          pendingTicker={pendingTicker}
          pendingWatchlistItemId={pendingWatchlistItemId}
          themes={themes}
          tickerRows={tickerRows}
          watchlistItems={watchlistItems}
        />
      ) : null}

      <OwnerImportForm
        hasPreview={pendingPreview !== null}
        isConfirming={isConfirmingImport}
        isPreviewing={isPreviewingImport}
        onCancelPreview={onCancelPreview}
        onConfirmImport={onConfirmImport}
        onPreview={onPreview}
        previewOwner={pendingPreview?.payload.owner ?? null}
      />

      {pendingPreview ? (
        <ImportPreview preview={pendingPreview.preview} warnings={pendingPreview.rowWarnings} />
      ) : null}

      {pendingPreview === null && lastWarnings.length > 0 ? (
        <ImportWarnings warnings={lastWarnings} />
      ) : null}
    </>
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

function ImportWarnings({ warnings }: { warnings: string[] }) {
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
