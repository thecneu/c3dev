import { useCallback, useMemo, useState } from 'react'

import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import {
  getAllowedGroups,
  getAllowedThemes,
  isPayloadChanged,
  toPayload,
  validatePayload,
} from '@/components/tagging/helpers/ticker-taxonomy-table-state-logic'
import { compareTickerRowsByStrategyThemeTicker } from '@/lib/ticker-taxonomy-sort'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

type ChangedTickerTaxonomyRow = {
  row: TickerTaxonomyItem
  payload: UpdateTickerTaxonomyPayload
}

type TickerTaxonomyDisplayRow = {
  row: TickerTaxonomyItem
  draft: UpdateTickerTaxonomyPayload
  allowedThemes: ThemeOption[]
  allowedGroups: ThemeGroupOption[]
  errorText: string
  hasChanged: boolean
  isSavingRow: boolean
}

type UseTickerTaxonomyTableStateParams = {
  rows: TickerTaxonomyItem[]
  groups: ThemeGroupOption[]
  themes: ThemeOption[]
  pendingTicker: string | null
  onSave: (ticker: string, payload: UpdateTickerTaxonomyPayload) => Promise<void>
}

type UseTickerTaxonomyTableStateResult = {
  displayRows: TickerTaxonomyDisplayRow[]
  changedCount: number
  isSavingAll: boolean
  canSaveAll: boolean
  onAssetTypeChange: (row: TickerTaxonomyItem, value: string) => void
  onStrategyBucketChange: (row: TickerTaxonomyItem, value: string) => void
  onThemeChange: (row: TickerTaxonomyItem, value: string) => void
  onGroupChange: (row: TickerTaxonomyItem, value: string) => void
  onSaveRow: (row: TickerTaxonomyItem) => Promise<void>
  onSaveAll: () => Promise<void>
}

export function useTickerTaxonomyTableState({
  rows,
  groups,
  themes,
  pendingTicker,
  onSave,
}: UseTickerTaxonomyTableStateParams): UseTickerTaxonomyTableStateResult {
  const [draftsByTicker, setDraftsByTicker] = useState<Record<string, UpdateTickerTaxonomyPayload>>({})
  const [errorByTicker, setErrorByTicker] = useState<Record<string, string>>({})
  const [isSavingAll, setIsSavingAll] = useState(false)

  const visibleRows = useMemo(() => rows.filter((row) => !row.isCash), [rows])
  const themeById = useMemo(() => {
    const map: Record<number, ThemeOption> = {}
    for (const theme of themes) {
      map[theme.id] = theme
    }
    return map
  }, [themes])
  const groupById = useMemo(() => {
    const map: Record<number, ThemeGroupOption> = {}
    for (const group of groups) {
      map[group.id] = group
    }
    return map
  }, [groups])

  const sortedRows = useMemo(
    () =>
      [...visibleRows].sort((left, right) => {
        const leftPayload = toPayload(left)
        const rightPayload = toPayload(right)
        return compareTickerRowsByStrategyThemeTicker(
          left,
          leftPayload,
          right,
          rightPayload,
          themeById,
          groupById,
        )
      }),
    [groupById, themeById, visibleRows],
  )

  const displayRows = useMemo(
    () =>
      sortedRows.map((row) => {
        const draft = draftsByTicker[row.ticker] ?? toPayload(row)
        return {
          row,
          draft,
          allowedThemes: getAllowedThemes(draft, themes),
          allowedGroups: getAllowedGroups(draft, groups),
          errorText: errorByTicker[row.ticker] ?? '',
          hasChanged: isPayloadChanged(draft, row),
          isSavingRow: pendingTicker === row.ticker,
        }
      }),
    [draftsByTicker, errorByTicker, groups, pendingTicker, sortedRows, themes],
  )

  const changedRows = useMemo(
    () =>
      displayRows.flatMap<ChangedTickerTaxonomyRow>((entry) => {
        if (!entry.hasChanged) {
          return []
        }
        return [{ row: entry.row, payload: entry.draft }]
      }),
    [displayRows],
  )

  const applyDraft = useCallback(
    (
      row: TickerTaxonomyItem,
      buildNext: (currentDraft: UpdateTickerTaxonomyPayload) => UpdateTickerTaxonomyPayload,
    ) => {
      setDraftsByTicker((current) => {
        const currentDraft = current[row.ticker] ?? toPayload(row)
        return {
          ...current,
          [row.ticker]: buildNext(currentDraft),
        }
      })
      setErrorByTicker((current) => ({ ...current, [row.ticker]: '' }))
    },
    [],
  )

  const onAssetTypeChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      applyDraft(row, (currentDraft) => ({
        assetType: value === '' ? null : (value as 'stock' | 'etf'),
        strategyBucket: value === '' ? null : currentDraft.strategyBucket ?? 'growth',
        themeId: value === '' ? null : currentDraft.themeId,
        groupId: value === '' ? null : currentDraft.groupId,
      }))
    },
    [applyDraft],
  )

  const onStrategyBucketChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      applyDraft(row, (currentDraft) => ({
        assetType: currentDraft.assetType,
        strategyBucket: value === '' ? null : (value as 'core' | 'growth'),
        themeId: value === '' ? null : currentDraft.themeId,
        groupId: value === '' ? null : currentDraft.groupId,
      }))
    },
    [applyDraft],
  )

  const onThemeChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      const nextThemeId = value === '' ? null : Number(value)
      applyDraft(row, (currentDraft) => ({
        assetType: currentDraft.assetType,
        strategyBucket: currentDraft.strategyBucket,
        themeId: nextThemeId,
        groupId:
          nextThemeId !== null &&
          currentDraft.groupId !== null &&
          groupById[currentDraft.groupId]?.themeId === nextThemeId
            ? currentDraft.groupId
            : null,
      }))
    },
    [applyDraft, groupById],
  )

  const onGroupChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      applyDraft(row, (currentDraft) => ({
        assetType: currentDraft.assetType,
        strategyBucket: currentDraft.strategyBucket,
        themeId: currentDraft.themeId,
        groupId: value === '' ? null : Number(value),
      }))
    },
    [applyDraft],
  )

  const onSaveRow = useCallback(
    async (row: TickerTaxonomyItem): Promise<void> => {
      const payload = draftsByTicker[row.ticker] ?? toPayload(row)
      const validationError = validatePayload(row, payload, themeById, groupById)
      if (validationError) {
        setErrorByTicker((current) => ({ ...current, [row.ticker]: validationError }))
        return
      }

      await onSave(row.ticker, payload)
    },
    [draftsByTicker, groupById, onSave, themeById],
  )

  const onSaveAll = useCallback(async (): Promise<void> => {
    if (isSavingAll || pendingTicker !== null || changedRows.length === 0) {
      return
    }

    const nextErrors: Record<string, string> = {}
    for (const changed of changedRows) {
      const validationError = validatePayload(changed.row, changed.payload, themeById, groupById)
      if (validationError) {
        nextErrors[changed.row.ticker] = validationError
      }
    }

    setErrorByTicker((current) => {
      const next = { ...current }
      for (const changed of changedRows) {
        next[changed.row.ticker] = nextErrors[changed.row.ticker] ?? ''
      }
      return next
    })

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSavingAll(true)
    try {
      await changedRows.reduce<Promise<void>>((chain, changed) => {
        return chain.then(() => onSave(changed.row.ticker, changed.payload))
      }, Promise.resolve())
    } finally {
      setIsSavingAll(false)
    }
  }, [changedRows, groupById, isSavingAll, onSave, pendingTicker, themeById])

  return {
    displayRows,
    changedCount: changedRows.length,
    isSavingAll,
    canSaveAll: changedRows.length > 0 && !isSavingAll && pendingTicker === null,
    onAssetTypeChange,
    onStrategyBucketChange,
    onThemeChange,
    onGroupChange,
    onSaveRow,
    onSaveAll,
  }
}
