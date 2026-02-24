import { useCallback, useMemo, useState } from 'react'

import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { compareTickerRowsByStrategyThemeTicker } from '@/lib/ticker-taxonomy-sort'
import { type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'
import {
  getAllowedThemes,
  isPayloadChanged,
  toPayload,
  validatePayload,
} from '@/components/ticker-taxonomy-table/ticker-taxonomy-table-state-logic'

type ChangedTickerTaxonomyRow = {
  row: TickerTaxonomyItem
  payload: UpdateTickerTaxonomyPayload
}

type TickerTaxonomyDisplayRow = {
  row: TickerTaxonomyItem
  draft: UpdateTickerTaxonomyPayload
  allowedThemes: ThemeOption[]
  errorText: string
  hasChanged: boolean
  isSavingRow: boolean
}

type UseTickerTaxonomyTableStateParams = {
  rows: TickerTaxonomyItem[]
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
  onSaveRow: (row: TickerTaxonomyItem) => Promise<void>
  onSaveAll: () => Promise<void>
}

export function useTickerTaxonomyTableState({
  rows,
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

  const sortedRows = useMemo(
    () =>
      [...visibleRows].sort((left, right) => {
        const leftPayload = toPayload(left)
        const rightPayload = toPayload(right)
        return compareTickerRowsByStrategyThemeTicker(left, leftPayload, right, rightPayload, themeById)
      }),
    [themeById, visibleRows],
  )

  const displayRows = useMemo(
    () =>
      sortedRows.map((row) => {
        const draft = draftsByTicker[row.ticker] ?? toPayload(row)
        return {
          row,
          draft,
          allowedThemes: getAllowedThemes(draft, themes),
          errorText: errorByTicker[row.ticker] ?? '',
          hasChanged: isPayloadChanged(draft, row),
          isSavingRow: pendingTicker === row.ticker,
        }
      }),
    [draftsByTicker, errorByTicker, pendingTicker, sortedRows, themes],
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

  const applyDraft = useCallback((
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
  }, [])

  const onAssetTypeChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      applyDraft(row, (currentDraft) => ({
        assetType: value === '' ? null : (value as 'stock' | 'etf'),
        strategyBucket: value === '' ? null : currentDraft.strategyBucket ?? 'growth',
        themeId: value === '' ? null : currentDraft.themeId,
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
      }))
    },
    [applyDraft],
  )

  const onThemeChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      applyDraft(row, (currentDraft) => ({
        assetType: currentDraft.assetType,
        strategyBucket: currentDraft.strategyBucket,
        themeId: value === '' ? null : Number(value),
      }))
    },
    [applyDraft],
  )

  const onSaveRow = useCallback(async (row: TickerTaxonomyItem): Promise<void> => {
    const payload = draftsByTicker[row.ticker] ?? toPayload(row)
    const validationError = validatePayload(row, payload, themeById)
    if (validationError) {
      setErrorByTicker((current) => ({ ...current, [row.ticker]: validationError }))
      return
    }

    await onSave(row.ticker, payload)
  }, [draftsByTicker, onSave, themeById])

  const onSaveAll = useCallback(async (): Promise<void> => {
    if (isSavingAll || pendingTicker !== null || changedRows.length === 0) {
      return
    }

    const nextErrors: Record<string, string> = {}
    for (const changed of changedRows) {
      const validationError = validatePayload(changed.row, changed.payload, themeById)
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
  }, [changedRows, isSavingAll, onSave, pendingTicker, themeById])

  return {
    displayRows,
    changedCount: changedRows.length,
    isSavingAll,
    canSaveAll: changedRows.length > 0 && !isSavingAll && pendingTicker === null,
    onAssetTypeChange,
    onStrategyBucketChange,
    onThemeChange,
    onSaveRow,
    onSaveAll,
  }
}
