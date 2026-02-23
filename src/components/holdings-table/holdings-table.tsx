import { type AggregatedTableRow } from '@/lib/portfolio-view'

interface HoldingsTableProps {
  rows: AggregatedTableRow[]
  selectedTotalDollar: number
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const AMOUNT_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 4,
})

export function HoldingsTable({ rows, selectedTotalDollar }: HoldingsTableProps) {
  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      <div className='flex items-center justify-between gap-3'>
        <h2 className='text-base font-semibold'>Holdings</h2>
        <p className='text-sm text-muted-foreground'>Selected Total: {MONEY_FORMATTER.format(selectedTotalDollar)}</p>
      </div>

      {rows.length === 0 ? (
        <div className='rounded-md border border-border p-4 text-sm text-muted-foreground'>
          No holdings match your selected owners/account types.
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-sm'>
            <thead>
              <tr className='bg-muted/40'>
                <th className='px-2 py-1.5 text-left'>Ticker</th>
                <th className='px-2 py-1.5 text-right'>Qty</th>
                <th className='px-2 py-1.5 text-right'>Price</th>
                <th className='px-2 py-1.5 text-right'>% 1D</th>
                <th className='px-2 py-1.5 text-right'>Total $</th>
                <th className='px-2 py-1.5 text-right'>% of selected total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.ticker} className='border-t border-border'>
                  <td className='px-2 py-1.5 font-medium'>{row.ticker}</td>
                  <td className='px-2 py-1.5 text-right'>{formatQuantity(row)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatPrice(row)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatDayChangePercent(row.dayChangePercent)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatTotal(row)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatPercent(row.percentOfSelectedTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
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
