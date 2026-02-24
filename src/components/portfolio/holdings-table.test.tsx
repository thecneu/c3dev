import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type AggregatedTableRow, type AggregatedTableSort } from '@/lib/portfolio-view'

import { HoldingsTable } from './holdings-table'

const ROWS: AggregatedTableRow[] = [
  {
    ticker: 'AAPL',
    isCash: false,
    quantity: 2,
    price: 100,
    totalDollar: 200,
    percentOfSelectedTotal: 0.8,
    valuationStatus: 'ok',
    dayChangePercent: 1.234,
  },
  {
    ticker: 'MSFT',
    isCash: false,
    quantity: 1,
    price: 50,
    totalDollar: 50,
    percentOfSelectedTotal: 0.2,
    valuationStatus: 'ok',
    dayChangePercent: -2,
  },
  {
    ticker: 'CASH',
    isCash: true,
    quantity: null,
    price: null,
    totalDollar: 10,
    percentOfSelectedTotal: 0.04,
    valuationStatus: 'ok',
    dayChangePercent: null,
  },
]

const DEFAULT_SORT: AggregatedTableSort = {
  key: 'totalDollar',
  direction: 'desc',
}

describe('HoldingsTable', () => {
  it('renders a % 1D column with formatted day change values', () => {
    renderHoldingsTable()

    expect(screen.getByText('% 1D')).toBeInTheDocument()
    expect(screen.getByText('+1.23%')).toBeInTheDocument()
    expect(screen.getByText('-2.00%')).toBeInTheDocument()
    expect(screen.getByText('--')).toBeInTheDocument()
  })

  it('requests ticker sort when ticker header is clicked', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()

    renderHoldingsTable({
      onSortChange,
      sort: {
        key: 'totalDollar',
        direction: 'desc',
      },
    })

    await user.click(screen.getByRole('button', { name: 'Sort by Ticker' }))

    expect(onSortChange).toHaveBeenCalledWith({
      key: 'ticker',
      direction: 'asc',
    })
  })

  it('toggles sort direction for active sort header', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()

    renderHoldingsTable({
      onSortChange,
      sort: {
        key: 'ticker',
        direction: 'asc',
      },
    })

    await user.click(screen.getByRole('button', { name: 'Sort by Ticker' }))

    expect(onSortChange).toHaveBeenCalledWith({
      key: 'ticker',
      direction: 'desc',
    })
  })
})

function renderHoldingsTable({
  onSortChange = vi.fn(),
  sort = DEFAULT_SORT,
}: {
  onSortChange?: (sort: AggregatedTableSort) => void
  sort?: AggregatedTableSort
} = {}) {
  render(
    <HoldingsTable
      onSortChange={onSortChange}
      rows={ROWS}
      selectedTotalDollar={260}
      sort={sort}
    />,
  )
}
