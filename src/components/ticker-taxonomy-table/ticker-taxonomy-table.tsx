import { useCallback } from 'react'
import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'
import { TickerTaxonomyRow } from '@/components/ticker-taxonomy-table/ticker-taxonomy-row'
import { useTickerTaxonomyTableState } from '@/components/ticker-taxonomy-table/use-ticker-taxonomy-table-state'
import { Button } from '@/components/ui/button'

type TickerTaxonomyTableProps = {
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
  const {
    displayRows,
    changedCount,
    isSavingAll,
    canSaveAll,
    onAssetTypeChange,
    onStrategyBucketChange,
    onThemeChange,
    onSaveRow,
    onSaveAll,
  } = useTickerTaxonomyTableState({
    rows,
    themes,
    pendingTicker,
    onSave,
  })
  const handleSaveAllClick = useCallback(() => {
    void onSaveAll()
  }, [onSaveAll])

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
          {isSavingAll ? 'Saving all...' : changedCount > 0 ? `Save All (${changedCount})` : 'Save All'}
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
              <th className='px-2 py-1.5 text-right'>Action</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((entry) => {
              return (
                <TickerTaxonomyRow
                  key={entry.row.ticker}
                  allowedThemes={entry.allowedThemes}
                  draft={entry.draft}
                  errorText={entry.errorText}
                  hasChanged={entry.hasChanged}
                  isDisabled={isSavingAll || entry.isSavingRow}
                  isSavingRow={entry.isSavingRow}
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
