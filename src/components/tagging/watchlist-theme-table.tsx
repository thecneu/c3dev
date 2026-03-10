import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ChangeEvent } from 'react'

import { type UpdateWatchlistItemPayload, type WatchlistItem } from '@/api/types'
import { formatThemeDisplayName } from '@/lib/theme-label'
import { type ThemeOption } from '@/lib/taxonomy'

import { Button } from '@/components/ui/button'

type WatchlistThemeTableProps = {
  items: WatchlistItem[]
  onSave: (itemId: number, payload: UpdateWatchlistItemPayload) => Promise<void>
  pendingItemId: number | null
  themes: ThemeOption[]
}

export function WatchlistThemeTable({
  items,
  onSave,
  pendingItemId,
  themes,
}: WatchlistThemeTableProps) {
  const [draftThemeByItemId, setDraftThemeByItemId] = useState<Record<number, number | null>>({})
  const [isSavingAll, setIsSavingAll] = useState(false)
  const previousThemeByItemIdRef = useRef<Record<number, number | null>>({})
  const sortedItems = useMemo(() => [...items].sort((left, right) => left.ticker.localeCompare(right.ticker)), [items])

  useEffect(() => {
    setDraftThemeByItemId((current) => {
      const next: Record<number, number | null> = {}

      for (const item of sortedItems) {
        const currentDraftThemeId = current[item.id]
        const previousThemeId = previousThemeByItemIdRef.current[item.id]
        const hasServerThemeChanged = previousThemeId !== item.themeId
        if (currentDraftThemeId === undefined || hasServerThemeChanged) {
          next[item.id] = item.themeId
          continue
        }
        next[item.id] = currentDraftThemeId
      }

      return next
    })

    const nextPreviousThemeByItemId: Record<number, number | null> = {}
    for (const item of sortedItems) {
      nextPreviousThemeByItemId[item.id] = item.themeId
    }
    previousThemeByItemIdRef.current = nextPreviousThemeByItemId
  }, [sortedItems])

  const displayRows = useMemo(
    () =>
      sortedItems.map((item) => {
        const draftThemeId = readDraftThemeId(draftThemeByItemId, item)
        return {
          draftThemeId,
          hasChanged: draftThemeId !== item.themeId,
          isSavingRow: pendingItemId === item.id,
          item,
        }
      }),
    [draftThemeByItemId, pendingItemId, sortedItems],
  )

  const changedRows = useMemo(
    () =>
      displayRows.flatMap((entry) => {
        if (!entry.hasChanged) {
          return []
        }
        return [{ item: entry.item, themeId: entry.draftThemeId }]
      }),
    [displayRows],
  )
  const canSaveAll = changedRows.length > 0 && !isSavingAll && pendingItemId === null

  const handleThemeChange = useCallback((itemId: number, value: string) => {
    setDraftThemeByItemId((current) => ({
      ...current,
      [itemId]: value === '' ? null : Number(value),
    }))
  }, [])

  const handleSaveRow = useCallback(async (item: WatchlistItem): Promise<void> => {
    const nextThemeId = readDraftThemeId(draftThemeByItemId, item)
    await onSave(item.id, { themeId: nextThemeId })
  }, [draftThemeByItemId, onSave])

  const handleSaveAll = useCallback(async (): Promise<void> => {
    if (!canSaveAll) {
      return
    }

    setIsSavingAll(true)
    try {
      await changedRows.reduce<Promise<void>>((chain, changed) => {
        return chain.then(() => onSave(changed.item.id, { themeId: changed.themeId }))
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
            Assign a theme for saved watchlist tickers. Holdings will show a blank category until one is set.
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
              <th className="px-2 py-1.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((entry) => (
              <WatchlistThemeRow
                draftThemeId={entry.draftThemeId}
                hasChanged={entry.hasChanged}
                isDisabled={isSavingAll || entry.isSavingRow}
                isSavingRow={entry.isSavingRow}
                item={entry.item}
                key={entry.item.id}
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
  draftThemeId: number | null
  hasChanged: boolean
  isDisabled: boolean
  isSavingRow: boolean
  item: WatchlistItem
  onSaveRow: (item: WatchlistItem) => Promise<void>
  onThemeChange: (itemId: number, value: string) => void
  themes: ThemeOption[]
}

function WatchlistThemeRow({
  draftThemeId,
  hasChanged,
  isDisabled,
  isSavingRow,
  item,
  onSaveRow,
  onThemeChange,
  themes,
}: WatchlistThemeRowProps) {
  const handleThemeChange = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    onThemeChange(item.id, event.target.value)
  }, [item.id, onThemeChange])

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
          onChange={handleThemeChange}
          value={draftThemeId ?? ''}
        >
          <option value="">Unclassified</option>
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {formatThemeDisplayName(theme.name)}
            </option>
          ))}
        </select>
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

function readDraftThemeId(
  draftThemeByItemId: Record<number, number | null>,
  item: WatchlistItem,
): number | null {
  if (Object.hasOwn(draftThemeByItemId, item.id)) {
    return draftThemeByItemId[item.id] ?? null
  }
  return item.themeId
}
