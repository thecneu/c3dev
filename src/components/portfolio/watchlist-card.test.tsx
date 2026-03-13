import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type PriceItem, type WatchlistItem } from '@/api/types'

import { WatchlistCard } from './watchlist-card'

const ITEMS: WatchlistItem[] = [
  {
    id: 10,
    ticker: 'RKLB',
    themeId: 1,
    themeName: 'space',
    groupId: 10,
    groupName: 'launch',
  },
  {
    id: 11,
    ticker: 'NVDA',
    themeId: 2,
    themeName: 'hardware',
    groupId: 11,
    groupName: 'networking',
  },
  {
    id: 12,
    ticker: 'AAPL',
    themeId: 2,
    themeName: 'hardware',
    groupId: null,
    groupName: null,
  },
]

const PRICES: Record<string, PriceItem> = {
  AAPL: {
    symbol: 'AAPL',
    price: 201.12,
    dayChangePercent: -1.25,
    asOfIso: '2026-03-10T00:00:00+00:00',
    source: 'live',
    error: null,
  },
  NVDA: {
    symbol: 'NVDA',
    price: 501.34,
    dayChangePercent: 0.75,
    asOfIso: '2026-03-10T00:00:00+00:00',
    source: 'live',
    error: null,
  },
  RKLB: {
    symbol: 'RKLB',
    price: 19.42,
    dayChangePercent: 3.5,
    asOfIso: '2026-03-10T00:00:00+00:00',
    source: 'live',
    error: null,
  },
}

const EMPTY_ITEMS: WatchlistItem[] = []
const EMPTY_PRICES: Record<string, PriceItem> = {}

describe('WatchlistCard', () => {
  it('renders rows as a sortable ticker, category, percent, and price table', () => {
    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        pricesByTicker={PRICES}
      />,
    )

    expect(screen.getByRole('button', { name: 'Ticker' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Category' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '%' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Ticker' })).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByRole('columnheader', { name: 'Category' })).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByRole('columnheader', { name: '%' })).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByRole('columnheader', { name: '$' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '$' })).not.toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Action' })).not.toBeInTheDocument()

    expect(readTickers()).toEqual(['RKLB', 'NVDA', 'AAPL'])

    const row = screen.getByText('RKLB').closest('tr')
    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).getByText('Space')).toBeInTheDocument()
    expect(within(row as HTMLElement).getByText('Launch')).toBeInTheDocument()
    expect(within(row as HTMLElement).getByText('+3.50%')).toBeInTheDocument()
    expect(within(row as HTMLElement).getByText('$19.42')).toBeInTheDocument()
  })

  it('does not delete a row when the subgroup text is clicked', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={onDelete}
        pricesByTicker={PRICES}
      />,
    )

    await user.click(screen.getByText('Launch'))

    expect(onDelete).not.toHaveBeenCalled()
  })

  it('toggles sort direction for ticker, category, and percent but not price', async () => {
    const user = userEvent.setup()

    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        pricesByTicker={PRICES}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Ticker' }))
    expect(readTickers()).toEqual(['AAPL', 'NVDA', 'RKLB'])
    expect(screen.getByRole('columnheader', { name: 'Ticker' })).toHaveAttribute('aria-sort', 'ascending')

    await user.click(screen.getByRole('button', { name: 'Ticker' }))
    expect(readTickers()).toEqual(['RKLB', 'NVDA', 'AAPL'])
    expect(screen.getByRole('columnheader', { name: 'Ticker' })).toHaveAttribute('aria-sort', 'descending')

    await user.click(screen.getByRole('button', { name: 'Category' }))
    expect(readTickers()).toEqual(['NVDA', 'AAPL', 'RKLB'])
    expect(screen.getByRole('columnheader', { name: 'Category' })).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getByRole('columnheader', { name: 'Ticker' })).toHaveAttribute('aria-sort', 'none')

    await user.click(screen.getByRole('button', { name: 'Category' }))
    expect(readTickers()).toEqual(['RKLB', 'NVDA', 'AAPL'])
    expect(screen.getByRole('columnheader', { name: 'Category' })).toHaveAttribute('aria-sort', 'descending')

    await user.click(screen.getByRole('button', { name: '%' }))
    expect(readTickers()).toEqual(['AAPL', 'NVDA', 'RKLB'])
    expect(screen.getByRole('columnheader', { name: '%' })).toHaveAttribute('aria-sort', 'ascending')

    await user.click(screen.getByRole('button', { name: '%' }))
    expect(readTickers()).toEqual(['RKLB', 'NVDA', 'AAPL'])
    expect(screen.getByRole('columnheader', { name: '%' })).toHaveAttribute('aria-sort', 'descending')
  })

  it('submits a new watchlist row with only a ticker on Enter', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={EMPTY_ITEMS}
        onCreate={onCreate}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        pricesByTicker={EMPTY_PRICES}
      />,
    )

    await user.type(screen.getByLabelText('Watchlist ticker'), 'nvda')
    await user.keyboard('{Enter}')

    expect(onCreate).toHaveBeenCalledWith({
      ticker: 'nvda',
    })
  })

  it('does not submit on Enter while create is pending', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating
        isLoading={false}
        items={EMPTY_ITEMS}
        onCreate={onCreate}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        pricesByTicker={EMPTY_PRICES}
      />,
    )

    const tickerInput = screen.getByLabelText('Watchlist ticker')
    const form = tickerInput.closest('form')
    expect(form).not.toBeNull()
    expect(tickerInput).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Submitting...' }))
    form?.requestSubmit()

    expect(onCreate).not.toHaveBeenCalled()
  })

  it('deletes a row when clicked and does not render empty helper text', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={onDelete}
        pricesByTicker={PRICES}
      />,
    )

    const row = screen.getByText('RKLB').closest('tr')
    expect(row).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Delete watchlist item RKLB' })).toBeInTheDocument()
    await user.click(row as HTMLElement)

    expect(onDelete).toHaveBeenCalledWith(10)
    expect(screen.queryByText('No watchlist rows yet.')).not.toBeInTheDocument()
  })

  it('deletes only once when the row delete button is clicked', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={onDelete}
        pricesByTicker={PRICES}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Delete watchlist item RKLB' }))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith(10)
  })

  it('supports keyboard delete interaction and blocks pending rows', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)

    const { rerender } = render(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={null}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={onDelete}
        pricesByTicker={PRICES}
      />,
    )

    const deleteButton = screen.getByRole('button', { name: 'Delete watchlist item AAPL' })
    deleteButton.focus()
    expect(deleteButton).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')

    expect(onDelete).toHaveBeenCalledTimes(2)
    expect(onDelete).toHaveBeenNthCalledWith(1, 12)
    expect(onDelete).toHaveBeenNthCalledWith(2, 12)

    rerender(
      <WatchlistCard
        createErrorMessage={null}
        deleteItemId={12}
        isCreating={false}
        isLoading={false}
        items={ITEMS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={onDelete}
        pricesByTicker={PRICES}
      />,
    )

    const pendingRow = screen.getByRole('row', { name: /AAPL Hardware -1\.25% \$201\.12/ })
    const pendingDeleteButton = screen.getByRole('button', { name: 'Delete watchlist item AAPL' })
    expect(pendingRow).toHaveAttribute('aria-disabled', 'true')
    expect(pendingDeleteButton).toBeDisabled()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    await user.click(pendingRow)

    expect(onDelete).toHaveBeenCalledTimes(2)
  })
})

function readTickers(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => {
      const cells = within(row).getAllByRole('cell')
      const visibleTicker = cells[0]?.querySelector('[aria-hidden="true"]')
      return visibleTicker?.textContent?.trim() ?? ''
    })
}
