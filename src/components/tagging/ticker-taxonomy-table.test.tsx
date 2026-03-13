import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { TickerTaxonomyTable } from './ticker-taxonomy-table'

const THEMES: ThemeOption[] = [
  { id: 1, name: 'broad', isSystem: true },
  { id: 2, name: 'tech', isSystem: true },
  { id: 3, name: 'ai', isSystem: false },
  { id: 4, name: 'drone/defense', isSystem: false },
]

const GROUPS: ThemeGroupOption[] = [
  { id: 21, themeId: 3, name: 'cooling' },
  { id: 22, themeId: 3, name: 'networking' },
  { id: 23, themeId: 4, name: 'launch' },
]

const ROWS: TickerTaxonomyItem[] = [
  {
    ticker: 'MSFT',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 3,
    themeName: 'ai',
    groupId: 22,
    groupName: 'networking',
  },
  {
    ticker: 'AAPL',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 3,
    themeName: 'ai',
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'VTI',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'core',
    themeId: 1,
    themeName: 'broad',
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'IVV',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'core',
    themeId: 1,
    themeName: 'broad',
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'XLK',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'core',
    themeId: 2,
    themeName: 'tech',
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'ABBV',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'core',
    themeId: 3,
    themeName: 'ai',
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'ADBE',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'core',
    themeId: 3,
    themeName: 'ai',
    groupId: 21,
    groupName: 'cooling',
  },
  {
    ticker: 'QQQ',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'growth',
    themeId: 3,
    themeName: 'ai',
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'ZZZ',
    isCash: false,
    assetType: null,
    strategyBucket: null,
    themeId: null,
    themeName: null,
    groupId: null,
    groupName: null,
  },
  {
    ticker: 'CASH',
    isCash: true,
    assetType: null,
    strategyBucket: null,
    themeId: null,
    themeName: null,
    groupId: null,
    groupName: null,
  },
]

describe('TickerTaxonomyTable', () => {
  it('sorts core rows by ETF, then stock, then theme, then ticker', () => {
    renderTable()

    expect(readRenderedTickers()).toEqual(['IVV', 'VTI', 'XLK', 'ADBE', 'ABBV', 'MSFT', 'AAPL', 'QQQ', 'ZZZ'])
  })

  it('keeps row order stable while draft edits are unsaved', async () => {
    const user = userEvent.setup()
    renderTable()

    expect(readRenderedTickers()).toEqual(['IVV', 'VTI', 'XLK', 'ADBE', 'ABBV', 'MSFT', 'AAPL', 'QQQ', 'ZZZ'])

    const aaplRow = getRowByTicker('AAPL')
    await user.selectOptions(within(aaplRow).getByDisplayValue('Growth'), 'core')

    expect(readRenderedTickers()).toEqual(['IVV', 'VTI', 'XLK', 'ADBE', 'ABBV', 'MSFT', 'AAPL', 'QQQ', 'ZZZ'])
  })

  it('defaults strategy to Growth when type is set from unclassified', async () => {
    const user = userEvent.setup()
    renderTable()

    const zzzRow = getRowByTicker('ZZZ')
    const [typeSelect, strategySelect] = within(zzzRow).getAllByRole('combobox')

    await user.selectOptions(typeSelect, 'stock')

    expect(strategySelect).toHaveValue('growth')
  })

  it('saves all changed rows from the Save All action', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    renderTable({ onSave })

    const aaplRow = getRowByTicker('AAPL')
    await user.selectOptions(within(aaplRow).getByDisplayValue('Growth'), 'core')
    await user.selectOptions(within(aaplRow).getByDisplayValue('Ai'), '1')

    const vtiRow = getRowByTicker('VTI')
    await user.selectOptions(within(vtiRow).getByDisplayValue('Broad'), '2')

    await user.click(screen.getByRole('button', { name: 'Save All (2)' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(2)
    })

    expect(onSave).toHaveBeenNthCalledWith(1, 'VTI', {
      assetType: 'etf',
      strategyBucket: 'core',
      themeId: 2,
      groupId: null,
    })
    expect(onSave).toHaveBeenNthCalledWith(2, 'AAPL', {
      assetType: 'stock',
      strategyBucket: 'core',
      themeId: 1,
      groupId: null,
    })
  })

  it('blocks Save All when a changed row fails validation', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    renderTable({ onSave })

    const vtiRow = getRowByTicker('VTI')
    await user.selectOptions(within(vtiRow).getByDisplayValue('Broad'), '')
    await user.click(screen.getByRole('button', { name: 'Save All (1)' }))

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText("Core ETF requires 'broad' or 'tech' theme.")).toBeInTheDocument()
  })

  it('hides cash from the taxonomy table view', () => {
    renderTable()

    expect(screen.queryByText('CASH')).not.toBeInTheDocument()
  })

  it('formats slash theme names with spacing and capitalization', () => {
    renderTable()

    expect(screen.getAllByRole('option', { name: 'Drone / Defense' }).length).toBeGreaterThan(0)
  })

  it('renders blank labels for empty dropdown options', () => {
    renderTable()

    expect(screen.queryByRole('option', { name: 'Unclassified' })).not.toBeInTheDocument()
  })

  it('shows a group select only when the chosen theme has groups and clears invalid group drafts', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    renderTable({ onSave })

    const aaplRow = getRowByTicker('AAPL')
    expect(within(aaplRow).getByLabelText('Group for AAPL')).toBeInTheDocument()

    await user.selectOptions(within(aaplRow).getByLabelText('Group for AAPL'), '22')
    await user.selectOptions(within(aaplRow).getByDisplayValue('Ai'), '4')

    expect(within(aaplRow).getByLabelText('Group for AAPL')).toHaveValue('')

    await user.click(within(aaplRow).getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('AAPL', {
        assetType: 'stock',
        strategyBucket: 'growth',
        themeId: 4,
        groupId: null,
      })
    })
  })
})

function renderTable({
  onSave = vi.fn().mockResolvedValue(undefined),
}: {
  onSave?: (ticker: string, payload: {
    assetType: 'stock' | 'etf' | null
    strategyBucket: 'core' | 'growth' | null
    themeId: number | null
    groupId: number | null
  }) => Promise<void>
} = {}) {
  render(
    <TickerTaxonomyTable
      groups={GROUPS}
      onSave={onSave}
      pendingTicker={null}
      rows={ROWS}
      themes={THEMES}
    />,
  )
}

function getRowByTicker(ticker: string): HTMLTableRowElement {
  const row = screen.getByText(ticker).closest('tr')
  if (!row) {
    throw new Error(`Row for ticker ${ticker} was not found.`)
  }
  return row as HTMLTableRowElement
}

function readRenderedTickers(): string[] {
  const table = screen.getByRole('table')
  const bodyRows = within(table).getAllByRole('row').slice(1)

  return bodyRows.map((row) => {
    const tickerCell = within(row).getAllByRole('cell')[0]
    return tickerCell.textContent ?? ''
  })
}
