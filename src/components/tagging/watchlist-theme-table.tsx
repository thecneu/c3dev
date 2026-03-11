import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ChangeEvent } from 'react'

import { type UpdateWatchlistItemPayload, type WatchlistItem } from '@/api/types'
import { Button } from '@/components/ui/button'
import { formatThemeDisplayName } from '@/lib/theme-label'
import { type ThemeGroupOption, type ThemeOption } from '@/lib/taxonomy'

const EMPTY_GROUPS: ThemeGroupOption[] = []

type WatchlistThemeTableProps = {
  items: WatchlistItem[]
  groups?: ThemeGroupOption[]
  onSave: (itemId: number, payload: UpdateWatchlistItemPayload) => Promise<void>
  pendingItemId: number | null
  themes: ThemeOption[]
}

type DraftState = {
  themeId: number | null
  groupId: number | null
}

export function WatchlistThemeTable({
  items,
  groups = [],
  onSave,
  pendingItemId,
  themes,
}: WatchlistThemeTableProps) {
  const [draftByItemId, setDraftByItemId] = useState<Record<number, DraftState>>({})
  const [isSavingAll, setIsSavingAll] = useState(false)
  const previousItemStateRef = useRef<Record<number, DraftState>>({})
  const sortedItems = useMemo(() => [...items].sort((left, right) => left.ticker.localeCompare(right.ticker)), [items])
  const groupsByThemeId = useMemo(() => {
    const map: Record<number, ThemeGroupOption[]> = {}
    for (const group of groups) {
      if (!map[group.themeId]) {
        map[group.themeId] = []
      }
      map[group.themeId]?.push(group)
    }
    for (const themeId of Object.keys(map)) {
      map[Number(themeId)]?.sort((left, right) => left.name.localeCompare(right.name))
    }
    return map
  }, [groups])

  useEffect(() => {
    setDraftByItemId((current) => {
      const next: Record<number, DraftState> = {}

      for (const item of sortedItems) {
        const currentDraft = current[item.id]
        const previousServer = previousItemStateRef.current[item.id]
        const nextServer = { themeId: item.themeId, groupId: item.groupId }
        const hasServerChanged =
          previousServer?.themeId !== nextServer.themeId || previousServer?.groupId !== nextServer.groupId

        if (currentDraft === undefined || hasServerChanged) {
          next[item.id] = nextServer
          continue
        }
        next[item.id] = currentDraft
      }

      return next
    })

    const nextPreviousState: Record<number, DraftState> = {}
    for (const item of sortedItems) {
      nextPreviousState[item.id] = {
        themeId: item.themeId,
        groupId: item.groupId,
      }
    }
    previousItemStateRef.current = nextPreviousState
  }, [sortedItems])

  const displayRows = useMemo(
    () =>
      sortedItems.map((item) => {
        const draft = readDraft(draftByItemId, item)
        return {
          draft,
          hasChanged: draft.themeId !== item.themeId || draft.groupId !== item.groupId,
          isSavingRow: pendingItemId === item.id,
          item,
        }
      }),
    [draftByItemId, pendingItemId, sortedItems],
  )

  const changedRows = useMemo(
    () =>
      displayRows.flatMap((entry) => {
        if (!entry.hasChanged) {
          return []
        }
        return [{ item: entry.item, payload: entry.draft }]
      }),
    [displayRows],
  )
  const canSaveAll = changedRows.length > 0 && !isSavingAll && pendingItemId === null

  const handleThemeChange = useCallback(
    (itemId: number, value: string) => {
      const nextThemeId = value === '' ? null : Number(value)
      setDraftByItemId((current) => {
        const currentDraft = current[itemId] ?? { themeId: null, groupId: null }
        const currentGroupId = currentDraft.groupId
        const nextGroupId =
          nextThemeId !== null &&
          currentGroupId !== null &&
          groups.some((group) => group.id === currentGroupId && group.themeId === nextThemeId)
            ? currentGroupId
            : null
        return {
          ...current,
          [itemId]: {
            themeId: nextThemeId,
            groupId: nextGroupId,
          },
        }
      })
    },
    [groups],
  )

  const handleGroupChange = useCallback((itemId: number, value: string) => {
    setDraftByItemId((current) => {
      const currentDraft = current[itemId] ?? { themeId: null, groupId: null }
      return {
        ...current,
        [itemId]: {
          themeId: currentDraft.themeId,
          groupId: value === '' ? null : Number(value),
        },
      }
    })
  }, [])

  const handleSaveRow = useCallback(
    async (item: WatchlistItem): Promise<void> => {
      await onSave(item.id, readDraft(draftByItemId, item))
    },
    [draftByItemId, onSave],
  )

  const handleSaveAll = useCallback(async (): Promise<void> => {
    if (!canSaveAll) {
      return
    }

    setIsSavingAll(true)
    try {
      await changedRows.reduce<Promise<void>>((chain, changed) => {
        return chain.then(() => onSave(changed.item.id, changed.payload))
      }, Promise.resolve())
    } finally {
      setIsSavingAll(false)
    }
  }, [canSaveAll, changedRows, onSave])
  const handleSaveAllClick = useCallback(() => {
    void handleSaveAll()
  }, [handleSaveAll])
  const saveAllLabel = getSaveAllLabel(isSavingAll, changedRows.length)

  if (sortedItems.length === 0) {
    return (
      <section className="rounded-md border border-border p-3">
        <h2 className="text-sm font-semibold">Watchlist</h2>
        <p className="mt-2 text-sm text-muted-foreground">No saved watchlist tickers yet.</p>
      </section>
    )
  }

  return (
    <section className="space-y-2 rounded-md border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Watchlist</h2>
          <p className="text-sm text-muted-foreground">
            Assign a theme and optional group for saved watchlist tickers.
          </p>
        </div>
        <Button disabled={!canSaveAll} onClick={handleSaveAllClick} size="sm" type="button" variant="outline">
          {saveAllLabel}
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/40">
              <th className="px-2 py-1.5 text-left">Ticker</th>
              <th className="px-2 py-1.5 text-left">Theme</th>
              <th className="px-2 py-1.5 text-left">Group</th>
              <th className="px-2 py-1.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((entry) => (
              <WatchlistThemeRow
                draft={entry.draft}
                groups={groupsByThemeId[entry.draft.themeId ?? -1] ?? EMPTY_GROUPS}
                hasChanged={entry.hasChanged}
                isDisabled={isSavingAll || entry.isSavingRow}
                isSavingRow={entry.isSavingRow}
                item={entry.item}
                key={entry.item.id}
                onGroupChange={handleGroupChange}
                onSaveRow={handleSaveRow}
                onThemeChange={handleThemeChange}
                themes={themes}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

type WatchlistThemeRowProps = {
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

function WatchlistThemeRow({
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
}: WatchlistThemeRowProps) {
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
    <tr className="border-t border-border">
      <td className="px-2 py-1.5 font-medium">{item.ticker}</td>
      <td className="px-2 py-1.5">
        <select
          aria-label={`Watchlist theme for ${item.ticker}`}
          className="w-full rounded border border-border bg-background px-2 py-1 text-sm"
          disabled={isDisabled}
          onChange={handleThemeSelect}
          value={draft.themeId ?? ''}
        >
          <option value="">Unclassified</option>
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {formatThemeDisplayName(theme.name)}
            </option>
          ))}
        </select>
      </td>
      <td className="px-2 py-1.5">
        {groups.length > 0 ? (
          <select
            aria-label={`Watchlist group for ${item.ticker}`}
            className="w-full rounded border border-border bg-background px-2 py-1 text-sm"
            disabled={isDisabled}
            onChange={handleGroupSelect}
            value={draft.groupId ?? ''}
          >
            <option value="">Unclassified</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {formatThemeDisplayName(group.name)}
              </option>
            ))}
          </select>
        ) : null}
      </td>
      <td className="px-2 py-1.5 text-right">
        <Button disabled={isDisabled || !hasChanged} onClick={handleSaveClick} size="sm" type="button" variant="outline">
          {isSavingRow ? 'Saving...' : 'Save'}
        </Button>
      </td>
    </tr>
  )
}

function getSaveAllLabel(isSavingAll: boolean, changedCount: number): string {
  if (isSavingAll) {
    return 'Saving all...'
  }
  if (changedCount > 0) {
    return `Save All (${changedCount})`
  }
  return 'Save All'
}

function readDraft(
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
