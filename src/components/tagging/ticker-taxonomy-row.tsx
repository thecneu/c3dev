import { useCallback } from 'react'
import { type ChangeEvent } from 'react'

import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { formatThemeDisplayName } from '@/lib/theme-label'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { Button } from '@/components/ui/button'

type TickerTaxonomyRowProps = {
  row: TickerTaxonomyItem
  draft: UpdateTickerTaxonomyPayload
  allowedThemes: ThemeOption[]
  allowedGroups: ThemeGroupOption[]
  errorText: string
  isSavingRow: boolean
  isDisabled: boolean
  hasChanged: boolean
  onAssetTypeChange: (row: TickerTaxonomyItem, value: string) => void
  onStrategyBucketChange: (row: TickerTaxonomyItem, value: string) => void
  onThemeChange: (row: TickerTaxonomyItem, value: string) => void
  onGroupChange: (row: TickerTaxonomyItem, value: string) => void
  onSave: (row: TickerTaxonomyItem) => Promise<void>
}

export function TickerTaxonomyRow({
  row,
  draft,
  allowedThemes,
  allowedGroups,
  errorText,
  isSavingRow,
  isDisabled,
  hasChanged,
  onAssetTypeChange,
  onStrategyBucketChange,
  onThemeChange,
  onGroupChange,
  onSave,
}: TickerTaxonomyRowProps) {
  const { isCash, ticker } = row
  const handleAssetTypeSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      onAssetTypeChange(row, event.target.value)
    },
    [onAssetTypeChange, row],
  )
  const handleStrategyBucketSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      onStrategyBucketChange(row, event.target.value)
    },
    [onStrategyBucketChange, row],
  )
  const handleThemeSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      onThemeChange(row, event.target.value)
    },
    [onThemeChange, row],
  )
  const handleGroupSelect = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      onGroupChange(row, event.target.value)
    },
    [onGroupChange, row],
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
      <td className='px-2 py-1.5'>
        {allowedGroups.length > 0 ? (
          <select
            aria-label={`Group for ${ticker}`}
            className='w-full rounded border border-border bg-background px-2 py-1 text-sm'
            disabled={isCash || draft.themeId === null || isDisabled}
            onChange={handleGroupSelect}
            value={draft.groupId ?? ''}
          >
            <option value=''>Unclassified</option>
            {allowedGroups.map((group) => (
              <option key={group.id} value={group.id}>
                {formatThemeDisplayName(group.name)}
              </option>
            ))}
          </select>
        ) : null}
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
