import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { type AggregatedTableRow } from '@/lib/portfolio-view'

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

describe('HoldingsTable', () => {
  it('renders a % 1D column with formatted day change values', () => {
    render(<HoldingsTable rows={ROWS} selectedTotalDollar={260} />)

    expect(screen.getByText('% 1D')).toBeInTheDocument()
    expect(screen.getByText('+1.23%')).toBeInTheDocument()
    expect(screen.getByText('-2.00%')).toBeInTheDocument()
    expect(screen.getByText('--')).toBeInTheDocument()
  })
})
