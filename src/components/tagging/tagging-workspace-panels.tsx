import { type UpdateTickerTaxonomyPayload, type UpdateWatchlistItemPayload, type WatchlistItem } from '@/api/types'
import { type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { ThemeManager } from '@/components/tagging/theme-manager'
import { TickerTaxonomyTable } from '@/components/tagging/ticker-taxonomy-table'
import { WatchlistThemeTable } from '@/components/tagging/watchlist-theme-table'

type TaggingWorkspacePanelsProps = {
  onCreateTheme: (name: string) => Promise<void>
  onDeleteTheme: (themeId: number) => Promise<void>
  onRenameTheme: (themeId: number, name: string) => Promise<void>
  onSaveTickerTaxonomy: (
    ticker: string,
    payload: UpdateTickerTaxonomyPayload,
  ) => Promise<void>
  onSaveWatchlistItem: (
    itemId: number,
    payload: UpdateWatchlistItemPayload,
  ) => Promise<void>
  pendingThemeAction: 'create' | 'rename' | 'delete' | null
  pendingThemeId: number | null
  pendingTicker: string | null
  pendingWatchlistItemId: number | null
  themes: ThemeOption[]
  tickerRows: TickerTaxonomyItem[]
  watchlistItems: WatchlistItem[]
}

export function TaggingWorkspacePanels({
  onCreateTheme,
  onDeleteTheme,
  onRenameTheme,
  onSaveTickerTaxonomy,
  onSaveWatchlistItem,
  pendingThemeAction,
  pendingThemeId,
  pendingTicker,
  pendingWatchlistItemId,
  themes,
  tickerRows,
  watchlistItems,
}: TaggingWorkspacePanelsProps) {
  return (
    <>
      <TickerTaxonomyTable
        onSave={onSaveTickerTaxonomy}
        pendingTicker={pendingTicker}
        rows={tickerRows}
        themes={themes}
      />
      <WatchlistThemeTable
        items={watchlistItems}
        onSave={onSaveWatchlistItem}
        pendingItemId={pendingWatchlistItemId}
        themes={themes}
      />
      <ThemeManager
        onCreate={onCreateTheme}
        onDelete={onDeleteTheme}
        onRename={onRenameTheme}
        pendingAction={pendingThemeAction}
        pendingThemeId={pendingThemeId}
        themes={themes}
      />
    </>
  )
}
