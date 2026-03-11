import { useCallback } from 'react'
import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'
import { TickerTaxonomyRow } from '@/components/tagging/ticker-taxonomy-row'
import { useTickerTaxonomyTableState } from '@/components/tagging/helpers/use-ticker-taxonomy-table-state'
import { Button } from '@/components/ui/button'

type TickerTaxonomyTableProps = {
  rows: TickerTaxonomyItem[]
  groups: ThemeGroupOption[]
  themes: ThemeOption[]
  pendingTicker: string | null
  onSave: (ticker: string, payload: UpdateTickerTaxonomyPayload) => Promise<void>
}

export function TickerTaxonomyTable({
  rows,
  groups,
  themes,
  pendingTicker,
  onSave,
}: TickerTaxonomyTableProps) {
  const {
    displayRows,
    changedCount,
    isSavingAll,
    canSaveAll,
    onAssetTypeChange,
    onStrategyBucketChange,
    onThemeChange,
    onGroupChange,
    onSaveRow,
    onSaveAll,
  } = useTickerTaxonomyTableState({
    groups,
    rows,
    themes,
    pendingTicker,
    onSave,
  })
  const handleSaveAllClick = useCallback(() => {
    void onSaveAll()
  }, [onSaveAll])
  const saveAllLabel = getSaveAllLabel(isSavingAll, changedCount)

  if (displayRows.length === 0) {
    return (
      <section className='rounded-md border border-border p-3'>
        <h2 className='text-sm font-semibold'>Ticker Taxonomy</h2>
        <p className='mt-2 text-sm text-muted-foreground'>No imported tickers available yet.</p>
      </section>
    )
  }

  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-sm font-semibold'>Ticker Taxonomy</h2>
        <Button
          disabled={!canSaveAll}
          onClick={handleSaveAllClick}
          size='sm'
          type='button'
          variant='outline'
        >
          {saveAllLabel}
        </Button>
      </div>
      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-sm'>
          <thead>
            <tr className='bg-muted/40'>
              <th className='px-2 py-1.5 text-left'>Ticker</th>
              <th className='px-2 py-1.5 text-left'>Type</th>
              <th className='px-2 py-1.5 text-left'>Strategy</th>
              <th className='px-2 py-1.5 text-left'>Theme</th>
              <th className='px-2 py-1.5 text-left'>Group</th>
              <th className='px-2 py-1.5 text-right'>Action</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((entry) => {
              return (
                <TickerTaxonomyRow
                  key={entry.row.ticker}
                  allowedThemes={entry.allowedThemes}
                  allowedGroups={entry.allowedGroups}
                  draft={entry.draft}
                  errorText={entry.errorText}
                  hasChanged={entry.hasChanged}
                  isDisabled={isSavingAll || entry.isSavingRow}
                  isSavingRow={entry.isSavingRow}
                  onGroupChange={onGroupChange}
                  onAssetTypeChange={onAssetTypeChange}
                  onSave={onSaveRow}
                  onStrategyBucketChange={onStrategyBucketChange}
                  onThemeChange={onThemeChange}
                  row={entry.row}
                />
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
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
