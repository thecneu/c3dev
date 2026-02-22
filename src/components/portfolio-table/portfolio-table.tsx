import { type PriceItem } from '@/adapters/backend-api'
import { type PortfolioTableRow } from '@/lib/tables'

interface PortfolioTableProps {
  title: string
  portfolioTotalDollar: number
  rows: PortfolioTableRow[]
  priceByTicker?: Record<string, PriceItem>
}

const AMOUNT_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 4,
})

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

export function PortfolioTable({ title, portfolioTotalDollar, rows, priceByTicker }: PortfolioTableProps) {
  return (
    <section className='space-y-2'>
      <h3 className='text-base font-semibold'>{title}</h3>
      <p className='text-sm text-muted-foreground'>Total: {MONEY_FORMATTER.format(portfolioTotalDollar)}</p>
      <table className='w-full border-collapse text-sm'>
        <thead>
          <tr className='bg-muted/40'>
            <th>Ticker</th>
            <th>Amount</th>
            <th>Last Price</th>
            <th>Total $</th>
            <th>% of total portfolio</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.ticker} className='border-t border-border'>
              <td className='px-2 py-1.5 font-medium'>{row.ticker}</td>
              <td className='px-2 py-1.5 text-right'>{formatAmount(row)}</td>
              <td className='px-2 py-1.5 text-right'>{formatPrice(row, priceByTicker)}</td>
              <td className='px-2 py-1.5 text-right'>{MONEY_FORMATTER.format(row.totalDollar)}</td>
              <td className='px-2 py-1.5 text-right'>{formatPercent(row.percentOfPortfolio)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function formatAmount(row: PortfolioTableRow): string {
  if (row.isCash || row.amount === null) {
    return ''
  }

  return AMOUNT_FORMATTER.format(row.amount)
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`
}

function formatPrice(
  row: PortfolioTableRow,
  priceByTicker?: Record<string, PriceItem>,
): string {
  if (row.isCash) {
    return ''
  }

  const price = priceByTicker?.[row.ticker]
  if (!price) {
    return '--'
  }

  if (price.price === null) {
    return price.source === 'error' ? 'err' : '--'
  }

  if (price.source === 'stale') {
    return `${MONEY_FORMATTER.format(price.price)}*`
  }

  return MONEY_FORMATTER.format(price.price)
}
