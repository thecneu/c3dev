import { useCallback, useMemo, useState } from 'react'

import { type UpdateTickerTaxonomyPayload } from '@/adapters/backend-api'
import { type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { TickerTaxonomyRow } from '@/components/ticker-taxonomy-table/ticker-taxonomy-row'

interface TickerTaxonomyTableProps {
  rows: TickerTaxonomyItem[]
  themes: ThemeOption[]
  pendingTicker: string | null
  onSave: (ticker: string, payload: UpdateTickerTaxonomyPayload) => Promise<void>
}

export function TickerTaxonomyTable({
  rows,
  themes,
  pendingTicker,
  onSave,
}: TickerTaxonomyTableProps) {
  const [draftsByTicker, setDraftsByTicker] = useState<Record<string, UpdateTickerTaxonomyPayload>>({})
  const [errorByTicker, setErrorByTicker] = useState<Record<string, string>>({})

  const normalizedRows = useMemo(
    () => [...rows].sort((left, right) => left.ticker.localeCompare(right.ticker)),
    [rows],
  )
  const themeById = useMemo(() => {
    const map: Record<number, ThemeOption> = {}
    for (const theme of themes) {
      map[theme.id] = theme
    }
    return map
  }, [themes])

  const handleFieldChange = useCallback((
    ticker: string,
    original: TickerTaxonomyItem,
    next: Partial<UpdateTickerTaxonomyPayload>,
  ): void => {
    setDraftsByTicker((current) => {
      const currentDraft = current[ticker] ?? toPayload(original)
      const merged: UpdateTickerTaxonomyPayload = {
        assetType: next.assetType === undefined ? currentDraft.assetType : next.assetType,
        strategyBucket: next.strategyBucket === undefined ? currentDraft.strategyBucket : next.strategyBucket,
        themeId: next.themeId === undefined ? currentDraft.themeId : next.themeId,
      }
      return { ...current, [ticker]: merged }
    })
    setErrorByTicker((current) => ({ ...current, [ticker]: '' }))
  }, [])

  const handleAssetTypeChange = useCallback(
    (row: TickerTaxonomyItem, draft: UpdateTickerTaxonomyPayload, value: string) => {
      handleFieldChange(row.ticker, row, {
        assetType: value === '' ? null : (value as 'stock' | 'etf'),
        strategyBucket: value === '' ? null : draft.strategyBucket,
        themeId: value === '' ? null : draft.themeId,
      })
    },
    [handleFieldChange],
  )

  const handleStrategyBucketChange = useCallback(
    (row: TickerTaxonomyItem, draft: UpdateTickerTaxonomyPayload, value: string) => {
      handleFieldChange(row.ticker, row, {
        strategyBucket: value === '' ? null : (value as 'core' | 'growth'),
        themeId: value === '' ? null : draft.themeId,
      })
    },
    [handleFieldChange],
  )

  const handleThemeChange = useCallback(
    (row: TickerTaxonomyItem, value: string) => {
      handleFieldChange(row.ticker, row, {
        themeId: value === '' ? null : Number(value),
      })
    },
    [handleFieldChange],
  )

  const handleSave = useCallback(async (row: TickerTaxonomyItem): Promise<void> => {
    const payload = draftsByTicker[row.ticker] ?? toPayload(row)
    const validationError = validatePayload(row, payload, themeById)
    if (validationError) {
      setErrorByTicker((current) => ({ ...current, [row.ticker]: validationError }))
      return
    }

    await onSave(row.ticker, payload)
  }, [draftsByTicker, onSave, themeById])

  if (normalizedRows.length === 0) {
    return (
      <section className='rounded-md border border-border p-3'>
        <h2 className='text-sm font-semibold'>Ticker Taxonomy</h2>
        <p className='mt-2 text-sm text-muted-foreground'>No imported tickers available yet.</p>
      </section>
    )
  }

  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      <h2 className='text-sm font-semibold'>Ticker Taxonomy</h2>
      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-sm'>
          <thead>
            <tr className='bg-muted/40'>
              <th className='px-2 py-1.5 text-left'>Ticker</th>
              <th className='px-2 py-1.5 text-left'>Type</th>
              <th className='px-2 py-1.5 text-left'>Strategy</th>
              <th className='px-2 py-1.5 text-left'>Theme</th>
              <th className='px-2 py-1.5 text-right'>Action</th>
            </tr>
          </thead>
          <tbody>
            {normalizedRows.map((row) => {
              const draft = draftsByTicker[row.ticker] ?? toPayload(row)
              const isSaving = pendingTicker === row.ticker
              const allowedThemes = getAllowedThemes(draft, themes)
              const hasChanged = isPayloadChanged(draft, row)
              const errorText = errorByTicker[row.ticker] ?? ''

              return (
                <TickerTaxonomyRow
                  key={row.ticker}
                  allowedThemes={allowedThemes}
                  draft={draft}
                  errorText={errorText}
                  hasChanged={hasChanged}
                  isSaving={isSaving}
                  onAssetTypeChange={handleAssetTypeChange}
                  onSave={handleSave}
                  onStrategyBucketChange={handleStrategyBucketChange}
                  onThemeChange={handleThemeChange}
                  row={row}
                />
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function getAllowedThemes(
  payload: UpdateTickerTaxonomyPayload,
  themes: ThemeOption[],
): ThemeOption[] {
  if (payload.assetType === 'etf' && payload.strategyBucket === 'core') {
    return themes.filter((theme) => theme.name === 'broad' || theme.name === 'tech')
  }
  return themes
}

function toPayload(row: TickerTaxonomyItem): UpdateTickerTaxonomyPayload {
  return {
    assetType: row.assetType,
    strategyBucket: row.strategyBucket,
    themeId: row.themeId,
  }
}

function isPayloadChanged(payload: UpdateTickerTaxonomyPayload, row: TickerTaxonomyItem): boolean {
  if (payload.assetType !== row.assetType) {
    return true
  }
  if (payload.strategyBucket !== row.strategyBucket) {
    return true
  }
  return payload.themeId !== row.themeId
}

function validatePayload(
  row: TickerTaxonomyItem,
  payload: UpdateTickerTaxonomyPayload,
  themeById: Record<number, ThemeOption>,
): string | null {
  if (row.isCash) {
    if (payload.assetType !== null || payload.strategyBucket !== null || payload.themeId !== null) {
      return 'Cash ticker cannot set type, strategy, or theme.'
    }
    return null
  }

  if (payload.assetType === null) {
    if (payload.strategyBucket !== null || payload.themeId !== null) {
      return 'Unclassified ticker must leave strategy and theme empty.'
    }
    return null
  }

  if (payload.strategyBucket === null && payload.themeId !== null) {
    return 'Theme cannot be set without strategy.'
  }

  if (payload.assetType === 'etf' && payload.strategyBucket === 'core') {
    if (payload.themeId === null) {
      return "Core ETF requires 'broad' or 'tech' theme."
    }
    const themeName = themeById[payload.themeId]?.name
    if (themeName !== 'broad' && themeName !== 'tech') {
      return "Core ETF requires 'broad' or 'tech' theme."
    }
  }

  return null
}
