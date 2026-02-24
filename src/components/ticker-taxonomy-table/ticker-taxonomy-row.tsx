import { useCallback } from 'react'
import { type ChangeEvent } from 'react'

import { type UpdateTickerTaxonomyPayload } from '@/adapters/backend-api'
import { formatThemeDisplayName } from '@/lib/theme-label'
import { type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { Button } from '@/components/ui/button'

interface TickerTaxonomyRowProps {
  row: TickerTaxonomyItem
  draft: UpdateTickerTaxonomyPayload
  allowedThemes: ThemeOption[]
  errorText: string
  isSavingRow: boolean
  isDisabled: boolean
  hasChanged: boolean
  onAssetTypeChange: (row: TickerTaxonomyItem, draft: UpdateTickerTaxonomyPayload, value: string) => void
  onStrategyBucketChange: (row: TickerTaxonomyItem, draft: UpdateTickerTaxonomyPayload, value: string) => void
  onThemeChange: (row: TickerTaxonomyItem, value: string) => void
  onSave: (row: TickerTaxonomyItem) => Promise<void>
}

export function TickerTaxonomyRow({
  row,
  draft,
  allowedThemes,
  errorText,
  isSavingRow,
  isDisabled,
  hasChanged,
  onAssetTypeChange,
  onStrategyBucketChange,
  onThemeChange,
  onSave,
}: TickerTaxonomyRowProps) {
  const { isCash, ticker } = row

  const handleAssetTypeSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const { value } = event.target
      onAssetTypeChange(row, draft, value)
    },
    [draft, onAssetTypeChange, row],
  )

  const handleStrategyBucketSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const { value } = event.target
      onStrategyBucketChange(row, draft, value)
    },
    [draft, onStrategyBucketChange, row],
  )

  const handleThemeSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const { value } = event.target
      onThemeChange(row, value)
    },
    [onThemeChange, row],
  )

  const handleSaveClick = useCallback(() => {
    void onSave(row)
  }, [onSave, row])

  return (
    <tr className='border-t border-border'>
      <td className='px-2 py-1.5 font-medium'>{ticker}</td>
      <td className='px-2 py-1.5'>
        <select
          className='w-full rounded border border-border bg-background px-2 py-1 text-sm'
          disabled={isCash || isDisabled}
          onChange={handleAssetTypeSelect}
          value={draft.assetType ?? ''}
        >
          <option value=''>Unclassified</option>
          <option value='stock'>Stock</option>
          <option value='etf'>ETF</option>
        </select>
      </td>
      <td className='px-2 py-1.5'>
        <select
          className='w-full rounded border border-border bg-background px-2 py-1 text-sm'
          disabled={isCash || draft.assetType === null || isDisabled}
          onChange={handleStrategyBucketSelect}
          value={draft.strategyBucket ?? ''}
        >
          <option value=''>Unclassified</option>
          <option value='core'>Core</option>
          <option value='growth'>Growth</option>
        </select>
      </td>
      <td className='px-2 py-1.5'>
        <select
          className='w-full rounded border border-border bg-background px-2 py-1 text-sm'
          disabled={isCash || draft.strategyBucket === null || isDisabled}
          onChange={handleThemeSelect}
          value={draft.themeId ?? ''}
        >
          <option value=''>Unclassified</option>
          {allowedThemes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {formatThemeDisplayName(theme.name)}
            </option>
          ))}
        </select>
        {errorText ? <p className='mt-1 text-xs text-destructive'>{errorText}</p> : null}
      </td>
      <td className='px-2 py-1.5 text-right'>
        <Button
          disabled={isDisabled || !hasChanged}
          onClick={handleSaveClick}
          size='sm'
          type='button'
          variant='outline'
        >
          {isSavingRow ? 'Saving...' : 'Save'}
        </Button>
      </td>
    </tr>
  )
}
