import { type ChangeEvent, useCallback } from 'react'

import { type UpdateWatchlistItemPayload, type WatchlistItem } from '@/api/types'
import { Button } from '@/components/ui/button'
import { formatGroupDisplayName, formatThemeDisplayName } from '@/lib/theme-label'
import { type ThemeGroupOption, type ThemeOption } from '@/lib/taxonomy'

type DraftState = {
  themeId: number | null
  groupId: number | null
}

type WatchlistThemeTableRowProps = {
  draft: DraftState
  groups: ThemeGroupOption[]
  hasChanged: boolean
  isDisabled: boolean
  isSavingRow: boolean
  item: WatchlistItem
  onGroupChange: (itemId: number, value: string) => void
  onSaveRow: (item: WatchlistItem) => Promise<void>
  onThemeChange: (itemId: number, value: string) => void
  themes: ThemeOption[]
}

export function WatchlistThemeTableRow({
  draft,
  groups,
  hasChanged,
  isDisabled,
  isSavingRow,
  item,
  onGroupChange,
  onSaveRow,
  onThemeChange,
  themes,
}: WatchlistThemeTableRowProps) {
  const handleThemeSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      onThemeChange(item.id, event.target.value)
    },
    [item.id, onThemeChange],
  )
  const handleGroupSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      onGroupChange(item.id, event.target.value)
    },
    [item.id, onGroupChange],
  )
  const handleSaveClick = useCallback(() => {
    void onSaveRow(item)
  }, [item, onSaveRow])

  return (
    <tr className='border-t border-border'>
      <td className='px-2 py-1.5 font-medium'>{item.ticker}</td>
      <td className='px-2 py-1.5'>
        <select
          aria-label={`Watchlist theme for ${item.ticker}`}
          className='w-full rounded border border-border bg-background px-2 py-1 text-sm'
          disabled={isDisabled}
          onChange={handleThemeSelect}
          value={draft.themeId ?? ''}
        >
          <option value=''></option>
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {formatThemeDisplayName(theme.name)}
            </option>
          ))}
        </select>
      </td>
      <td className='px-2 py-1.5'>
        {groups.length > 0 ? (
          <select
            aria-label={`Watchlist group for ${item.ticker}`}
            className='w-full rounded border border-border bg-background px-2 py-1 text-sm'
            disabled={isDisabled}
            onChange={handleGroupSelect}
            value={draft.groupId ?? ''}
          >
            <option value=''></option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {formatGroupDisplayName(group.name)}
              </option>
            ))}
          </select>
        ) : null}
      </td>
      <td className='px-2 py-1.5 text-right'>
        <Button disabled={isDisabled || !hasChanged} onClick={handleSaveClick} size='sm' type='button' variant='outline'>
          {isSavingRow ? 'Saving...' : 'Save'}
        </Button>
      </td>
    </tr>
  )
}

export function getSaveAllLabel(isSavingAll: boolean, changedCount: number): string {
  if (isSavingAll) {
    return 'Saving all...'
  }
  if (changedCount > 0) {
    return `Save All (${changedCount})`
  }
  return 'Save All'
}

export function readDraft(
  draftByItemId: Record<number, DraftState>,
  item: WatchlistItem,
): DraftState {
  if (Object.hasOwn(draftByItemId, item.id)) {
    return draftByItemId[item.id] ?? { themeId: item.themeId, groupId: item.groupId }
  }
  return {
    themeId: item.themeId,
    groupId: item.groupId,
  }
}

export type { DraftState, UpdateWatchlistItemPayload }
