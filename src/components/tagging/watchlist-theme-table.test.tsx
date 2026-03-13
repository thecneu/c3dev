import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type ThemeOption } from '@/lib/taxonomy'
import { type WatchlistItem } from '@/api/types'

import { WatchlistThemeTable } from './watchlist-theme-table'

const THEMES: ThemeOption[] = [
  { id: 1, name: 'space', isSystem: false },
  { id: 2, name: 'income', isSystem: false },
]

const ITEMS: WatchlistItem[] = [
  {
    id: 10,
    ticker: 'RKLB',
    themeId: null,
    themeName: null,
  },
]

const MULTI_ITEMS: WatchlistItem[] = [
  {
    id: 10,
    ticker: 'RKLB',
    themeId: null,
    themeName: null,
  },
  {
    id: 11,
    ticker: 'AAPL',
    themeId: 2,
    themeName: 'income',
  },
]
const THEMED_ITEMS: WatchlistItem[] = [
  {
    id: 10,
    ticker: 'RKLB',
    themeId: 1,
    themeName: 'space',
  },
]

describe('WatchlistThemeTable', () => {
  it('renders watchlist rows with a theme column only', () => {
    render(
      <WatchlistThemeTable
        items={ITEMS}
        onSave={vi.fn().mockResolvedValue(undefined)}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Ticker' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Type' })).not.toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Strategy' })).not.toBeInTheDocument()
  })

  it('renders blank labels for empty dropdown options', () => {
    render(
      <WatchlistThemeTable
        items={ITEMS}
        onSave={vi.fn().mockResolvedValue(undefined)}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    expect(screen.queryByRole('option', { name: 'Unclassified' })).not.toBeInTheDocument()
  })

  it('saves the selected theme for a watchlist row', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistThemeTable
        items={ITEMS}
        onSave={onSave}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    await user.selectOptions(screen.getByLabelText('Watchlist theme for RKLB'), '1')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSave).toHaveBeenCalledWith(10, { themeId: 1, groupId: null })
  })

  it('saves only changed rows from Save All and reflects changed count', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistThemeTable
        items={MULTI_ITEMS}
        onSave={onSave}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    await user.selectOptions(screen.getByLabelText('Watchlist theme for RKLB'), '1')
    await user.selectOptions(screen.getByLabelText('Watchlist theme for AAPL'), '1')

    await user.click(screen.getByRole('button', { name: 'Save All (2)' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(2)
    })

    expect(onSave).toHaveBeenNthCalledWith(1, 11, { themeId: 1, groupId: null })
    expect(onSave).toHaveBeenNthCalledWith(2, 10, { themeId: 1, groupId: null })
  })

  it('allows clearing a selected theme back to Unclassified', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <WatchlistThemeTable
        items={MULTI_ITEMS}
        onSave={onSave}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    const aaplTheme = screen.getByLabelText('Watchlist theme for AAPL') as HTMLSelectElement
    expect(aaplTheme.value).toBe('2')

    await user.selectOptions(aaplTheme, '')
    expect(aaplTheme.value).toBe('')
    await user.click(screen.getByRole('button', { name: 'Save All (1)' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1)
    })
    expect(onSave).toHaveBeenCalledWith(11, { themeId: null, groupId: null })
  })

  it('disables Save All when there are no changed rows', () => {
    render(
      <WatchlistThemeTable
        items={MULTI_ITEMS}
        onSave={vi.fn().mockResolvedValue(undefined)}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    expect(screen.getByRole('button', { name: 'Save All' })).toBeDisabled()
  })

  it('resets the draft value when the row data changes', () => {
    const { rerender } = render(
      <WatchlistThemeTable
        items={THEMED_ITEMS}
        onSave={vi.fn().mockResolvedValue(undefined)}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    const select = screen.getByLabelText('Watchlist theme for RKLB') as HTMLSelectElement
    expect(select.value).toBe('1')

    rerender(
      <WatchlistThemeTable
        items={ITEMS}
        onSave={vi.fn().mockResolvedValue(undefined)}
        pendingItemId={null}
        themes={THEMES}
      />,
    )

    expect(select.value).toBe('')
  })
})
