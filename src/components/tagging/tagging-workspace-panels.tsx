import { type UpdateTickerTaxonomyPayload, type UpdateWatchlistItemPayload, type WatchlistItem } from '@/api/types'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { ThemeManager } from '@/components/tagging/theme-manager'
import { TickerTaxonomyTable } from '@/components/tagging/ticker-taxonomy-table'
import { WatchlistThemeTable } from '@/components/tagging/watchlist-theme-table'

type TaggingWorkspacePanelsProps = {
  onCreateGroup: (themeId: number, name: string) => Promise<void>
  onCreateTheme: (name: string) => Promise<void>
  onDeleteGroup: (groupId: number) => Promise<void>
  onDeleteTheme: (themeId: number) => Promise<void>
  onRenameGroup: (groupId: number, name: string) => Promise<void>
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
  pendingGroupAction: 'rename' | 'delete' | null
  pendingGroupId: number | null
  pendingGroupThemeId: number | null
  pendingThemeId: number | null
  pendingTicker: string | null
  pendingWatchlistItemId: number | null
  groups: ThemeGroupOption[]
  themes: ThemeOption[]
  tickerRows: TickerTaxonomyItem[]
  watchlistItems: WatchlistItem[]
}

export function TaggingWorkspacePanels({
  onCreateGroup,
  onCreateTheme,
  onDeleteGroup,
  onDeleteTheme,
  onRenameGroup,
  onRenameTheme,
  onSaveTickerTaxonomy,
  onSaveWatchlistItem,
  pendingGroupAction,
  pendingGroupId,
  pendingGroupThemeId,
  pendingThemeAction,
  pendingThemeId,
  pendingTicker,
  pendingWatchlistItemId,
  groups,
  themes,
  tickerRows,
  watchlistItems,
}: TaggingWorkspacePanelsProps) {
  return (
    <>
      <TickerTaxonomyTable
        groups={groups}
        onSave={onSaveTickerTaxonomy}
        pendingTicker={pendingTicker}
        rows={tickerRows}
        themes={themes}
      />
      <WatchlistThemeTable
        groups={groups}
        items={watchlistItems}
        onSave={onSaveWatchlistItem}
        pendingItemId={pendingWatchlistItemId}
        themes={themes}
      />
      <ThemeManager
        groups={groups}
        onCreateGroup={onCreateGroup}
        onCreate={onCreateTheme}
        onDeleteGroup={onDeleteGroup}
        onDelete={onDeleteTheme}
        onRenameGroup={onRenameGroup}
        onRename={onRenameTheme}
        pendingAction={pendingThemeAction}
        pendingGroupAction={pendingGroupAction}
        pendingGroupId={pendingGroupId}
        pendingGroupThemeId={pendingGroupThemeId}
        pendingThemeId={pendingThemeId}
        themes={themes}
      />
    </>
  )
}
