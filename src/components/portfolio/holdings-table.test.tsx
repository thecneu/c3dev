import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type AggregatedTableRow, type AggregatedTableSort } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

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

const LEADING_PERCENT_BY_TICKER: Record<string, number | null> = {
  AAPL: 0.34,
  MSFT: 0.66,
  CASH: null,
}

const TARGET_DOLLAR_BY_TICKER: Record<string, number> = {
  AAPL: 190,
  MSFT: 0,
  CASH: 0,
}

const TARGET_PERCENT_OF_CONTEXT_BY_TICKER: Record<string, number> = {
  AAPL: 0.3,
  MSFT: 0,
  CASH: 0,
}

const TARGET_PERCENT_OF_SELECTED_BY_TICKER: Record<string, number> = {
  AAPL: 0.75,
  MSFT: 0,
  CASH: 0,
}

const TAXONOMY_BY_TICKER: Record<string, TickerTaxonomyItem> = {
  AAPL: {
    ticker: 'AAPL',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 10,
    themeName: 'hardware',
    groupId: 101,
    groupName: 'networking',
  },
  MSFT: {
    ticker: 'MSFT',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 11,
    themeName: 'broad',
    groupId: null,
    groupName: null,
  },
  CASH: {
    ticker: 'CASH',
    isCash: true,
    assetType: null,
    strategyBucket: null,
    themeId: null,
    themeName: null,
    groupId: null,
    groupName: null,
  },
}

describe('HoldingsTable', () => {
  it('renders a % 1D column with formatted day change values', () => {
    renderHoldingsTable()

    expect(screen.getByText('% 1D')).toBeInTheDocument()
    expect(screen.getByText('+1.23%')).toBeInTheDocument()
    expect(screen.getByText('-2.00%')).toBeInTheDocument()
    expect(screen.getAllByText('--').length).toBeGreaterThan(0)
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

  it('renders ticker, type, category, and quantity as the first four columns', () => {
    renderHoldingsTable()

    const headers = screen.getAllByRole('columnheader').map((header) => header.textContent?.trim() ?? '')
    expect(headers.slice(0, 4)).toEqual(['Ticker', 'Type', 'Category', 'Qty'])
  })

  it('requests type sort when the type header is clicked', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()

    renderHoldingsTable({
      onSortChange,
      sort: {
        key: 'totalDollar',
        direction: 'desc',
      },
    })

    await user.click(screen.getByRole('button', { name: 'Sort by Type' }))

    expect(onSortChange).toHaveBeenCalledWith({
      key: 'type',
      direction: 'asc',
    })
  })

  it('sorts rows by type while keeping cash pinned first', () => {
    renderHoldingsTable({
      sort: {
        key: 'type',
        direction: 'asc',
      },
    })

    const tickerCells = screen.getAllByRole('cell', { name: /AAPL|MSFT|CASH/ })
    expect(tickerCells.map((cell) => cell.textContent)).toEqual(['CASH', 'MSFT', 'AAPL'])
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

  it('renders a % Theme/ETF column with context and total percentages', () => {
    renderHoldingsTable()

    expect(screen.getByText('% Theme/ETF')).toBeInTheDocument()
    expect(screen.getByText('34% (30.00%)')).toBeInTheDocument()
    expect(screen.getByText('66% (0.00%)')).toBeInTheDocument()
  })

  it('renders target percent + delta in % selected column and keeps Total $ plain', () => {
    renderHoldingsTable()

    expect(screen.getByText('(75.00%) -$10.00')).toBeInTheDocument()
    expect(screen.getByText('(0.00%) -$50.00')).toBeInTheDocument()
    const negativeDelta = screen.getByText('(75.00%) -$10.00')
    expect(negativeDelta).toHaveClass('text-red-600')

    const aaplRow = screen.getByRole('row', { name: /AAPL/ })
    const cells = within(aaplRow).getAllByRole('cell')
    expect(cells[6]?.textContent).toBe('$200.00')
    expect(cells[8]?.textContent).toContain('(75.00%) -$10.00')
  })

  it('places % Theme/ETF as the second-to-last column header', () => {
    renderHoldingsTable()

    const headers = screen.getAllByRole('columnheader').map((header) => header.textContent?.trim() ?? '')
    const themeIndex = headers.findIndex((header) => header.includes('% Theme/ETF'))
    expect(themeIndex).toBe(headers.length - 2)
  })

  it('requests % Theme/ETF sort when that header is clicked', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()

    renderHoldingsTable({
      onSortChange,
      sort: {
        key: 'totalDollar',
        direction: 'desc',
      },
    })

    await user.click(screen.getByRole('button', { name: 'Sort by % Theme/ETF' }))

    expect(onSortChange).toHaveBeenCalledWith({
      key: 'themeEtfPercent',
      direction: 'desc',
    })
  })

  it('sorts rows by % Theme/ETF while keeping cash pinned first', () => {
    renderHoldingsTable({
      sort: {
        key: 'themeEtfPercent',
        direction: 'desc',
      },
    })

    const tickerCells = screen.getAllByRole('cell', { name: /AAPL|MSFT|CASH/ })
    expect(tickerCells.map((cell) => cell.textContent)).toEqual(['CASH', 'MSFT', 'AAPL'])
  })

  it('shows centered selected total and keeps total when sidebar filtering is active', () => {
    renderHoldingsTable({
      filteredHoldingsTotalDollar: 250,
      isSidebarFilterActive: true,
    })

    const selectedTotal = screen.getByText('Selected Total: $250.00')
    expect(selectedTotal).toHaveClass('text-center')
    expect(selectedTotal.closest('div')).toHaveClass('grid')

    const total = screen.getByText('Total: $260.00')
    expect(total).toBeInTheDocument()
    expect(total).toHaveClass('text-right')
  })

  it('renders category text with group on a muted second line', () => {
    renderHoldingsTable()

    const aaplRow = screen.getByRole('row', { name: /AAPL/ })
    expect(within(aaplRow).getByText('Hardware')).toBeInTheDocument()
    const groupText = within(aaplRow).getByText('Networking')
    expect(groupText).toHaveClass('text-xs')
    expect(groupText).toHaveClass('text-muted-foreground')
  })

  it('requests category sort when the category header is clicked', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()

    renderHoldingsTable({
      onSortChange,
      sort: {
        key: 'totalDollar',
        direction: 'desc',
      },
    })

    await user.click(screen.getByRole('button', { name: 'Sort by Category' }))

    expect(onSortChange).toHaveBeenCalledWith({
      key: 'category',
      direction: 'asc',
    })
  })

  it('keeps blank groups last when category sorting is descending', () => {
    renderHoldingsTable({
      sort: {
        key: 'category',
        direction: 'desc',
      },
    })

    const tickerCells = screen.getAllByRole('cell', { name: /AAPL|MSFT|CASH/ })
    expect(tickerCells.map((cell) => cell.textContent)).toEqual(['CASH', 'AAPL', 'MSFT'])
  })
})

function renderHoldingsTable({
  filteredHoldingsTotalDollar = 0,
  onSortChange = vi.fn(),
  isSidebarFilterActive = false,
  sort = DEFAULT_SORT,
}: {
  filteredHoldingsTotalDollar?: number
  onSortChange?: (sort: AggregatedTableSort) => void
  isSidebarFilterActive?: boolean
  sort?: AggregatedTableSort
} = {}) {
  render(
    <HoldingsTable
      filteredHoldingsTotalDollar={filteredHoldingsTotalDollar}
      isSidebarFilterActive={isSidebarFilterActive}
      leadingPercentByTicker={LEADING_PERCENT_BY_TICKER}
      onSortChange={onSortChange}
      rows={ROWS}
      selectedTotalDollar={260}
      sort={sort}
      taxonomyByTicker={TAXONOMY_BY_TICKER}
      targetDollarByTicker={TARGET_DOLLAR_BY_TICKER}
      targetPercentOfContextByTicker={TARGET_PERCENT_OF_CONTEXT_BY_TICKER}
      targetPercentOfSelectedByTicker={TARGET_PERCENT_OF_SELECTED_BY_TICKER}
    />,
  )
}
