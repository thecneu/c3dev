import { type AggregatedTableRow, type AggregatedTableSort } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

import {
  compareCategoryRows,
  compareThemeEtfRows,
  compareTypeRows,
  formatSelectedTotal,
} from '@/components/portfolio/holdings-table-helpers'
import { HoldingsTableRow } from '@/components/portfolio/holdings-table-row'
import { HoldingsTableSortHeader } from '@/components/portfolio/holdings-table-sort-header'

type HoldingsTableProps = {
  rows: AggregatedTableRow[]
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
  leadingPercentByTicker: Record<string, number | null>
  targetDollarByTicker: Record<string, number>
  targetPercentOfContextByTicker: Record<string, number>
  targetPercentOfSelectedByTicker: Record<string, number>
  filteredHoldingsTotalDollar?: number
  selectedTotalDollar: number
  isSidebarFilterActive?: boolean
  sort: AggregatedTableSort
  onSortChange: (sort: AggregatedTableSort) => void
}

export function HoldingsTable({
  rows,
  taxonomyByTicker,
  leadingPercentByTicker,
  targetDollarByTicker,
  targetPercentOfContextByTicker,
  targetPercentOfSelectedByTicker,
  filteredHoldingsTotalDollar = 0,
  selectedTotalDollar,
  isSidebarFilterActive = false,
  sort,
  onSortChange,
}: HoldingsTableProps) {
  let displayedRows = rows
  if (sort.key === 'themeEtfPercent') {
    displayedRows = [...rows].sort((left, right) =>
      compareThemeEtfRows(left, right, sort.direction, leadingPercentByTicker),
    )
  } else if (sort.key === 'type') {
    displayedRows = [...rows].sort((left, right) =>
      compareTypeRows(left, right, sort.direction, taxonomyByTicker),
    )
  } else if (sort.key === 'category') {
    displayedRows = [...rows].sort((left, right) =>
      compareCategoryRows(left, right, sort.direction, taxonomyByTicker),
    )
  }

  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      {isSidebarFilterActive ? (
        <div className='grid grid-cols-[auto_1fr_auto] items-center gap-3'>
          <h2 className='text-base font-semibold'>Holdings</h2>
          <p className='text-center text-sm text-muted-foreground'>
            Selected Total: {formatSelectedTotal(filteredHoldingsTotalDollar)}
          </p>
          <p className='text-right text-sm text-muted-foreground'>Total: {formatSelectedTotal(selectedTotalDollar)}</p>
        </div>
      ) : (
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-base font-semibold'>Holdings</h2>
          <p className='text-sm text-muted-foreground'>Total: {formatSelectedTotal(selectedTotalDollar)}</p>
        </div>
      )}

      {rows.length === 0 ? (
        <div className='rounded-md border border-border p-4 text-sm text-muted-foreground'>
          No holdings match your selected owners/account types.
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-sm'>
            <thead>
              <tr className='bg-muted/40'>
                <HoldingsTableSortHeader
                  align='left'
                  currentSort={sort}
                  label='Ticker'
                  onSortChange={onSortChange}
                  sortKey='ticker'
                />
                <HoldingsTableSortHeader
                  align='left'
                  currentSort={sort}
                  label='Type'
                  onSortChange={onSortChange}
                  sortKey='type'
                />
                <HoldingsTableSortHeader
                  align='left'
                  currentSort={sort}
                  label='Category'
                  onSortChange={onSortChange}
                  sortKey='category'
                />
                <th className='px-2 py-1.5 text-right'>Qty</th>
                <th className='px-2 py-1.5 text-right'>Price</th>
                <HoldingsTableSortHeader
                  align='right'
                  currentSort={sort}
                  label='% 1D'
                  onSortChange={onSortChange}
                  sortKey='dayChangePercent'
                />
                <HoldingsTableSortHeader
                  align='right'
                  currentSort={sort}
                  label='Total $'
                  onSortChange={onSortChange}
                  sortKey='totalDollar'
                />
                <HoldingsTableSortHeader
                  align='right'
                  currentSort={sort}
                  label='% Theme/ETF'
                  onSortChange={onSortChange}
                  sortKey='themeEtfPercent'
                />
                <HoldingsTableSortHeader
                  align='right'
                  currentSort={sort}
                  label='% of selected total'
                  onSortChange={onSortChange}
                  sortKey='percentOfSelectedTotal'
                />
              </tr>
            </thead>
            <tbody>
              {displayedRows.map((row) => (
                <HoldingsTableRow
                  key={row.ticker}
                  leadingPercent={leadingPercentByTicker[row.ticker]}
                  row={row}
                  targetDollar={targetDollarByTicker[row.ticker]}
                  targetPercentOfContext={targetPercentOfContextByTicker[row.ticker]}
                  targetPercentOfSelected={targetPercentOfSelectedByTicker[row.ticker]}
                  taxonomy={taxonomyByTicker[row.ticker]}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
