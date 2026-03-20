import { useCallback } from 'react'

import {
  type AggregatedTableRow,
  type AggregatedTableSort,
  type AggregatedTableSortKey,
} from '@/lib/portfolio-view'

import { Button } from '@/components/ui/button'

type HoldingsTableProps = {
  rows: AggregatedTableRow[]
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

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const AMOUNT_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 4,
})

const CONTEXT_PERCENT_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
})

export function HoldingsTable({
  rows,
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
  const displayedRows =
    sort.key === 'themeEtfPercent'
      ? [...rows].sort((left, right) =>
          compareThemeEtfRows(left, right, sort.direction, leadingPercentByTicker),
        )
      : rows

  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      {isSidebarFilterActive ? (
        <div className='grid grid-cols-[auto_1fr_auto] items-center gap-3'>
          <h2 className='text-base font-semibold'>Holdings</h2>
          <p className='text-center text-sm text-muted-foreground'>
            Selected Total: {MONEY_FORMATTER.format(filteredHoldingsTotalDollar)}
          </p>
          <p className='text-right text-sm text-muted-foreground'>
            Total: {MONEY_FORMATTER.format(selectedTotalDollar)}
          </p>
        </div>
      ) : (
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-base font-semibold'>Holdings</h2>
          <p className='text-sm text-muted-foreground'>Total: {MONEY_FORMATTER.format(selectedTotalDollar)}</p>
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
                <SortHeader
                  align='left'
                  currentSort={sort}
                  label='Ticker'
                  onSortChange={onSortChange}
                  sortKey='ticker'
                />
                <th className='px-2 py-1.5 text-right'>Qty</th>
                <th className='px-2 py-1.5 text-right'>Price</th>
                <SortHeader
                  align='right'
                  currentSort={sort}
                  label='% 1D'
                  onSortChange={onSortChange}
                  sortKey='dayChangePercent'
                />
                <SortHeader
                  align='right'
                  currentSort={sort}
                  label='Total $'
                  onSortChange={onSortChange}
                  sortKey='totalDollar'
                />
                <SortHeader
                  align='right'
                  currentSort={sort}
                  label='% Theme/ETF'
                  onSortChange={onSortChange}
                  sortKey='themeEtfPercent'
                />
                <SortHeader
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
                <tr key={row.ticker} className='border-t border-border'>
                  <td className='px-2 py-1.5 font-medium'>{row.ticker}</td>
                  <td className='px-2 py-1.5 text-right'>{formatQuantity(row)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatPrice(row)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatDayChangePercent(row.dayChangePercent)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatTotal(row)}</td>
                  <td className='px-2 py-1.5 text-right'>
                    {formatThemeEtfPercent(
                      leadingPercentByTicker[row.ticker],
                      targetPercentOfContextByTicker[row.ticker],
                    )}
                  </td>
                  <td className='px-2 py-1.5 text-right'>
                    <p>{formatPercent(row.percentOfSelectedTotal)}</p>
                    <p className={formatTotalTargetDeltaClassName(row, targetDollarByTicker[row.ticker])}>
                      ({formatTargetPercent(targetPercentOfSelectedByTicker[row.ticker])}){' '}
                      {formatDollarDelta(row, targetDollarByTicker[row.ticker])}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

type SortHeaderProps = {
  align: 'left' | 'right'
  currentSort: AggregatedTableSort
  label: string
  onSortChange: (sort: AggregatedTableSort) => void
  sortKey: AggregatedTableSortKey
}

function SortHeader({ align, currentSort, label, onSortChange, sortKey }: SortHeaderProps) {
  const isActive = currentSort.key === sortKey
  const indicator = sortIndicator(isActive, currentSort.direction)
  const nextSort = buildNextSort(currentSort, sortKey)
  const handleSortClick = useCallback(() => {
    onSortChange(nextSort)
  }, [nextSort, onSortChange])

  return (
    <th className={`px-2 py-1.5 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <Button
        aria-label={`Sort by ${label}`}
        className={`h-auto px-0 py-0 font-semibold ${align === 'right' ? 'justify-end' : 'justify-start'}`}
        onClick={handleSortClick}
        size='sm'
        type='button'
        variant='ghost'
      >
        {label}
        {indicator}
      </Button>
    </th>
  )
}

function buildNextSort(currentSort: AggregatedTableSort, sortKey: AggregatedTableSortKey): AggregatedTableSort {
  if (currentSort.key === sortKey) {
    return {
      key: sortKey,
      direction: currentSort.direction === 'asc' ? 'desc' : 'asc',
    }
  }

  return {
    key: sortKey,
    direction: sortKey === 'ticker' ? 'asc' : 'desc',
  }
}

function formatQuantity(row: AggregatedTableRow): string {
  if (row.quantity === null) {
    return ''
  }
  return AMOUNT_FORMATTER.format(row.quantity)
}

function formatPrice(row: AggregatedTableRow): string {
  if (row.isCash) {
    return ''
  }

  if (row.price === null) {
    return row.valuationStatus === 'missing-price' ? 'missing' : '--'
  }

  return MONEY_FORMATTER.format(row.price)
}

function formatTotal(row: AggregatedTableRow): string {
  if (row.totalDollar === null) {
    return '--'
  }
  return MONEY_FORMATTER.format(row.totalDollar)
}

function formatDayChangePercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return '--'
  }

  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`
}

function formatThemeEtfPercent(
  leadingPercent: number | null | undefined,
  targetContextPercent: number | undefined,
): string {
  if (leadingPercent === null || leadingPercent === undefined || !Number.isFinite(leadingPercent)) {
    return '--'
  }
  return `${CONTEXT_PERCENT_FORMATTER.format(leadingPercent)} (${formatTargetPercent(targetContextPercent)})`
}

function formatTargetPercent(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) {
    return '0.00%'
  }
  return formatPercent(value)
}

function formatDollarDelta(
  row: AggregatedTableRow,
  targetDollar: number | undefined,
): string {
  if (row.isCash || row.totalDollar === null) {
    return '--'
  }

  const safeTargetDollar = Number.isFinite(targetDollar) ? (targetDollar ?? 0) : 0
  const deltaDollar = safeTargetDollar - row.totalDollar
  const abs = MONEY_FORMATTER.format(Math.abs(deltaDollar))
  if (deltaDollar > 0) {
    return `+${abs}`
  }
  if (deltaDollar < 0) {
    return `-${abs}`
  }
  return '$0.00'
}

function formatTotalTargetDeltaClassName(
  row: AggregatedTableRow,
  targetDollar: number | undefined,
): string {
  const baseClass = 'text-[10px] whitespace-nowrap'
  if (row.isCash || row.totalDollar === null) {
    return `${baseClass} text-muted-foreground`
  }

  const safeTargetDollar = Number.isFinite(targetDollar) ? (targetDollar ?? 0) : 0
  const deltaDollar = safeTargetDollar - row.totalDollar
  if (deltaDollar < 0) {
    return `${baseClass} text-red-600 font-semibold`
  }

  return `${baseClass} text-muted-foreground`
}

function compareThemeEtfRows(
  left: AggregatedTableRow,
  right: AggregatedTableRow,
  direction: AggregatedTableSort['direction'],
  leadingPercentByTicker: Record<string, number | null>,
): number {
  if (left.isCash !== right.isCash) {
    return left.isCash ? -1 : 1
  }

  const leftValue = normalizeContextPercent(leadingPercentByTicker[left.ticker])
  const rightValue = normalizeContextPercent(leadingPercentByTicker[right.ticker])

  const valueOrder = compareNullableNumbers(leftValue, rightValue, direction)
  if (valueOrder !== 0) {
    return valueOrder
  }

  return left.ticker.localeCompare(right.ticker)
}

function compareNullableNumbers(
  left: number | null,
  right: number | null,
  direction: AggregatedTableSort['direction'],
): number {
  if (left === null && right === null) {
    return 0
  }
  if (left === null) {
    return 1
  }
  if (right === null) {
    return -1
  }
  if (left === right) {
    return 0
  }
  return direction === 'asc' ? left - right : right - left
}

function normalizeContextPercent(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null
  }
  return value
}

function sortIndicator(isActive: boolean, direction: AggregatedTableSort['direction']): string {
  if (!isActive) {
    return ''
  }
  if (direction === 'asc') {
    return ' ^'
  }
  return ' v'
}
